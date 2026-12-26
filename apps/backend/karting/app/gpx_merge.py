from __future__ import annotations

import xml.etree.ElementTree as ET
from bisect import bisect_left
from datetime import datetime, timedelta
from math import cos, isfinite, radians
from pathlib import Path
from statistics import median

from .timeutils import parse_gpx_datetime

GPX_NS = "http://www.topografix.com/GPX/1/1"
MAX_MATCH_DISTANCE_SECONDS = 2.0
TIMEZONE_OFFSET_STEP_SECONDS = 15 * 60
MAX_TIMEZONE_OFFSET_SECONDS = 14 * 60 * 60
MIN_TIMEZONE_ALIGNMENT_OVERLAP_SECONDS = 60.0
MAX_SPATIAL_ALIGNMENT_DISTANCE_METERS = 150.0
MIN_SPATIAL_ALIGNMENT_MARGIN_METERS = 50.0


def _point_time(point: ET.Element) -> datetime | None:
    time_element = next(
        (child for child in point if child.tag.endswith("}time") or child.tag == "time"), None
    )
    if time_element is None or not time_element.text:
        return None
    try:
        return parse_gpx_datetime(time_element.text)
    except ValueError:
        return None


def _nearest_source_point(
    timestamp: datetime,
    timed_source: list[tuple[datetime, ET.Element]],
    source_times: list[datetime],
) -> tuple[datetime, ET.Element] | None:
    index = bisect_left(source_times, timestamp)
    candidates = timed_source[max(0, index - 1) : min(len(timed_source), index + 1)]
    if not candidates:
        return None
    nearest = min(candidates, key=lambda item: abs((item[0] - timestamp).total_seconds()))
    if abs((nearest[0] - timestamp).total_seconds()) > MAX_MATCH_DISTANCE_SECONDS:
        return None
    return timed_source[bisect_left(source_times, nearest[0])]


def _count_matches(
    target_times: list[datetime],
    timed_source: list[tuple[datetime, ET.Element]],
    offset: timedelta = timedelta(),
) -> int:
    source_times = [item[0] for item in timed_source]
    return sum(
        _nearest_source_point(timestamp - offset, timed_source, source_times) is not None
        for timestamp in target_times
    )


def _point_coordinates(point: ET.Element) -> tuple[float, float] | None:
    try:
        latitude, longitude = float(point.attrib["lat"]), float(point.attrib["lon"])
    except (KeyError, ValueError):
        return None
    if (
        not isfinite(latitude)
        or not isfinite(longitude)
        or not -90 <= latitude <= 90
        or not -180 <= longitude <= 180
    ):
        return None
    return latitude, longitude


def _spatial_alignment_distance(
    target_points: list[ET.Element],
    timed_source: list[tuple[datetime, ET.Element]],
    offset: timedelta,
) -> tuple[float, int] | None:
    """Return median GPS distance for timestamp matches under a candidate shift."""
    source_times = [timestamp for timestamp, _ in timed_source]
    distances: list[float] = []
    for point in target_points:
        target_coordinates = _point_coordinates(point)
        timestamp = _point_time(point)
        if target_coordinates is None or timestamp is None:
            continue
        nearest = _nearest_source_point(timestamp - offset, timed_source, source_times)
        if nearest is None:
            continue
        _, source_point = nearest
        source_coordinates = _point_coordinates(source_point)
        if source_coordinates is None:
            continue
        # Equirectangular distance is accurate enough at the short distances
        # expected between two GPS receivers on the same kart circuit.
        mean_latitude = (target_coordinates[0] + source_coordinates[0]) / 2
        latitude_meters = (target_coordinates[0] - source_coordinates[0]) * 111_320
        longitude_difference = (target_coordinates[1] - source_coordinates[1] + 180) % 360 - 180
        longitude_meters = longitude_difference * 111_320 * abs(cos(radians(mean_latitude)))
        distances.append((latitude_meters**2 + longitude_meters**2) ** 0.5)
    if not distances:
        return None
    return median(distances), len(distances)


def _timezone_adjusted_source(
    target_points: list[ET.Element], timed_source: list[tuple[datetime, ET.Element]]
) -> list[tuple[datetime, ET.Element]]:
    """Correct a whole-timezone difference when GPX tracks otherwise do not overlap."""
    target_times = [timestamp for point in target_points if (timestamp := _point_time(point))]
    if not target_times or not timed_source or _count_matches(target_times, timed_source):
        return timed_source

    target_start, target_end = min(target_times), max(target_times)
    source_start, source_end = timed_source[0][0], timed_source[-1][0]
    shorter_duration = min(
        (target_end - target_start).total_seconds(),
        (source_end - source_start).total_seconds(),
    )
    required_overlap = min(MIN_TIMEZONE_ALIGNMENT_OVERLAP_SECONDS, shorter_duration * 0.25)
    candidates: list[tuple[int, float, int]] = []

    for offset_seconds in range(
        -MAX_TIMEZONE_OFFSET_SECONDS,
        MAX_TIMEZONE_OFFSET_SECONDS + TIMEZONE_OFFSET_STEP_SECONDS,
        TIMEZONE_OFFSET_STEP_SECONDS,
    ):
        if offset_seconds == 0:
            continue
        offset = timedelta(seconds=offset_seconds)
        shifted_start = timed_source[0][0] + offset
        shifted_end = timed_source[-1][0] + offset
        overlap = (min(target_end, shifted_end) - max(target_start, shifted_start)).total_seconds()
        if overlap < required_overlap - MAX_MATCH_DISTANCE_SECONDS:
            continue
        match_count = _count_matches(target_times, timed_source, offset)
        if match_count:
            candidates.append((match_count, overlap, offset_seconds))

    if not candidates:
        return timed_source
    spatial_scores = [
        (
            _spatial_alignment_distance(
                target_points, timed_source, timedelta(seconds=offset_seconds)
            ),
            offset_seconds,
            match_count,
        )
        for match_count, _, offset_seconds in candidates
    ]
    if any(
        match_count >= 3 and (score is None or score[1] < 3)
        for score, _, match_count in spatial_scores
    ):
        return timed_source
    plausible_scores = [
        (score, offset_seconds)
        for score, offset_seconds, _ in spatial_scores
        if score is not None and score[1] >= 3 and score[0] <= MAX_SPATIAL_ALIGNMENT_DISTANCE_METERS
    ]
    if not plausible_scores:
        return timed_source
    plausible_scores.sort(key=lambda score: score[0][0])
    best_spatial_score = plausible_scores[0][0][0]
    if (
        len(plausible_scores) > 1
        and plausible_scores[1][0][0] - best_spatial_score < MIN_SPATIAL_ALIGNMENT_MARGIN_METERS
    ):
        return timed_source
    chosen_offset = plausible_scores[0][1]
    offset = timedelta(seconds=chosen_offset)
    return [(timestamp + offset, point) for timestamp, point in timed_source]


def merge_gpx_extensions(target_path: Path, source_path: Path) -> int:
    """Copy timestamp-aligned source track extensions onto generated MyChron points."""
    target_tree = ET.parse(target_path)
    source_root = ET.parse(source_path).getroot()
    source_points = [
        point
        for point in source_root.iter()
        if point.tag.endswith("}trkpt") or point.tag == "trkpt"
    ]
    timed_source = [
        (timestamp, point) for point in source_points if (timestamp := _point_time(point))
    ]
    if not timed_source:
        return 0
    timed_source.sort(key=lambda item: item[0])

    target_points = [
        point
        for point in target_tree.getroot().iter()
        if point.tag.endswith("}trkpt") or point.tag == "trkpt"
    ]
    timed_source = _timezone_adjusted_source(target_points, timed_source)

    merged = 0
    source_times = [item[0] for item in timed_source]
    for target_point in target_points:
        timestamp = _point_time(target_point)
        if timestamp is None:
            continue
        nearest = _nearest_source_point(timestamp, timed_source, source_times)
        if nearest is None:
            continue
        _, source_point = nearest
        source_extensions = next(
            (
                child
                for child in source_point
                if child.tag.endswith("}extensions") or child.tag == "extensions"
            ),
            None,
        )
        if source_extensions is None or not list(source_extensions):
            continue
        target_extensions = next(
            (
                child
                for child in target_point
                if child.tag.endswith("}extensions") or child.tag == "extensions"
            ),
            None,
        )
        if target_extensions is None:
            target_extensions = ET.SubElement(target_point, f"{{{GPX_NS}}}extensions")
        for extension in list(source_extensions):
            target_extensions.append(ET.fromstring(ET.tostring(extension, encoding="unicode")))
        merged += 1

    target_tree.write(target_path, encoding="utf-8", xml_declaration=True)
    return merged
