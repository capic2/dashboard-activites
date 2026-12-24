from __future__ import annotations

import xml.etree.ElementTree as ET
from datetime import datetime
from pathlib import Path

from .timeutils import parse_gpx_datetime

GPX_NS = "http://www.topografix.com/GPX/1/1"
MAX_MATCH_DISTANCE_SECONDS = 2.0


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

    merged = 0
    for target_point in target_tree.getroot().iter():
        if not (target_point.tag.endswith("}trkpt") or target_point.tag == "trkpt"):
            continue
        timestamp = _point_time(target_point)
        if timestamp is None:
            continue
        source_time, source_point = min(
            timed_source, key=lambda item: abs((item[0] - timestamp).total_seconds())
        )
        if abs((source_time - timestamp).total_seconds()) > MAX_MATCH_DISTANCE_SECONDS:
            continue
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
