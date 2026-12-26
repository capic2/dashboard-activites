from pathlib import Path
import xml.etree.ElementTree as ET

from karting.app.gpx_merge import merge_gpx_extensions


def test_merge_gpx_extensions_copies_timestamp_aligned_heart_rate(tmp_path: Path) -> None:
    target = tmp_path / "mychron.gpx"
    source = tmp_path / "watch.gpx"
    target.write_text(
        '<gpx xmlns="http://www.topografix.com/GPX/1/1"><trk><trkseg>'
        '<trkpt lat="1" lon="2"><time>2025-01-01T10:00:00Z</time>'
        '<extensions><mychron:rpm xmlns:mychron="urn:mychron">7000</mychron:rpm>'
        '<mychron:speed xmlns:mychron="urn:mychron">20</mychron:speed></extensions></trkpt>'
        '<trkpt lat="1" lon="2"><time>2025-01-01T10:00:03Z</time></trkpt>'
        "</trkseg></trk></gpx>",
        encoding="utf-8",
    )
    source.write_text(
        '<gpx xmlns="http://www.topografix.com/GPX/1/1" '
        'xmlns:gpxtpx="http://www.garmin.com/xmlschemas/TrackPointExtension/v1">'
        '<trk><trkseg><trkpt lat="1" lon="2"><time>2025-01-01T10:00:00Z</time>'
        "<extensions><gpxtpx:TrackPointExtension><gpxtpx:hr>142</gpxtpx:hr>"
        "</gpxtpx:TrackPointExtension></extensions></trkpt></trkseg></trk></gpx>",
        encoding="utf-8",
    )

    assert merge_gpx_extensions(target, source) == 1
    root = ET.parse(target).getroot()
    heart_rate = next(element for element in root.iter() if element.tag.endswith("}hr"))
    assert heart_rate.text == "142"
    extensions = [element for element in root.iter() if element.tag.endswith("}extensions")]
    assert len(extensions) == 1
    assert next(element for element in root.iter() if element.tag.endswith("}rpm")).text == "7000"
    assert next(element for element in root.iter() if element.tag.endswith("}speed")).text == "20"


def test_merge_gpx_extensions_ignores_points_outside_time_window(tmp_path: Path) -> None:
    target = tmp_path / "mychron.gpx"
    source = tmp_path / "watch.gpx"
    target.write_text(
        '<gpx><trk><trkseg><trkpt lat="1" lon="2">'
        "<time>2025-01-01T10:00:00Z</time></trkpt></trkseg></trk></gpx>",
        encoding="utf-8",
    )
    source.write_text(
        '<gpx><trk><trkseg><trkpt lat="1" lon="2"><time>2025-01-01T10:00:05Z</time>'
        "<extensions><hr>142</hr></extensions></trkpt></trkseg></trk></gpx>",
        encoding="utf-8",
    )

    assert merge_gpx_extensions(target, source) == 0
    assert "<extensions" not in target.read_text(encoding="utf-8")
