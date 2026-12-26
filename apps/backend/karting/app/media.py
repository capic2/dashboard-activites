from __future__ import annotations

import csv
import json
import shutil
import subprocess
from datetime import datetime
from functools import lru_cache
from pathlib import Path, PurePosixPath
from .config import settings
from .models import KartingSession
from .overlay_layout import video_role_key

VIDEO_SUFFIXES = {".mp4", ".mov", ".m4v"}
OSV_SUFFIX = ".osv"
CSV_SUFFIX = ".csv"
GPX_SUFFIX = ".gpx"


@lru_cache(maxsize=256)
def _probe_video_duration(path: str, _modified_ns: int, _size: int) -> int | None:
    executable = shutil.which("ffprobe")
    if not executable:
        return None
    try:
        result = subprocess.run(
            [
                executable,
                "-v",
                "error",
                "-show_entries",
                "format=duration",
                "-of",
                "default=noprint_wrappers=1:nokey=1",
                path,
            ],
            check=True,
            capture_output=True,
            text=True,
            timeout=3,
        )
        duration = float(result.stdout.strip())
        return round(duration) if duration >= 0 else None
    except (OSError, subprocess.SubprocessError, ValueError):
        return None


def video_duration_seconds(relative_path_value: str | None) -> int | None:
    try:
        path = resolve_media_path(relative_path_value)
        if not path or path.suffix.lower() not in VIDEO_SUFFIXES:
            return None
        stat = path.stat()
    except (OSError, ValueError):
        return None
    return _probe_video_duration(str(path), stat.st_mtime_ns, stat.st_size)


def session_local_video_paths(
    session: KartingSession,
    default_source: str,
    default_layout_json: str | None,
    *,
    youtube_anchor_path: str | None = None,
    media_root: Path | None = None,
) -> set[str]:
    used_paths: set[str] = set()
    main_source = session.main_video_source or default_source
    if session.video_path and main_source in {"auto", "session"}:
        used_paths.add(session.video_path)

    layout_json = session.overlay_layout_json or default_layout_json
    if not layout_json:
        return used_paths
    try:
        layout = json.loads(layout_json)
    except (TypeError, json.JSONDecodeError):
        return used_paths
    if not isinstance(layout, list):
        return used_paths

    pip_item = next(
        (
            item
            for item in layout
            if isinstance(item, dict)
            and item.get("type") == "pip"
            and item.get("visible") is not False
        ),
        None,
    )
    if not pip_item:
        return used_paths

    pip_source = str(pip_item.get("source") or "file:role:arriere")
    if not pip_source.startswith("file:"):
        return used_paths
    if pip_source in {"file:face", "file:pilote", "file:vol"}:
        if session.video_path:
            used_paths.add(session.video_path)
        return used_paths
    if not pip_source.startswith("file:role:"):
        return used_paths

    anchor = session.video_path or youtube_anchor_path
    if not anchor:
        return used_paths
    root = (media_root or settings.media_root).resolve()
    anchor_parent = PurePosixPath(anchor).parent
    folder = (root / Path(anchor_parent.as_posix())).resolve()
    if (folder != root and root not in folder.parents) or not folder.is_dir():
        return used_paths
    role = pip_source.removeprefix("file:role:")
    matches = sorted(
        path
        for path in folder.iterdir()
        if path.is_file()
        and not path.is_symlink()
        and path.suffix.lower() in VIDEO_SUFFIXES
        and video_role_key(path.name) == role
    )
    if len(matches) == 1:
        used_paths.add((anchor_parent / matches[0].name).as_posix())
    return used_paths


@lru_cache(maxsize=256)
def _probe_csv_metadata(
    path: str, _modified_ns: int, _size: int
) -> tuple[str | None, str | None, int | None]:
    metadata: dict[str, str] = {}
    try:
        with Path(path).open("r", newline="", encoding="utf-8-sig", errors="replace") as csv_file:
            for row in csv.reader(csv_file):
                if not row:
                    continue
                key = row[0].strip().casefold()
                if key in {"segment times", "beacon markers"} or (key == "time" and len(row) > 2):
                    break
                if len(row) >= 2 and key in {"session", "date", "time", "duration"}:
                    metadata.setdefault(key, row[1].strip())
    except (OSError, csv.Error):
        return None, None, None

    run_at = _parse_mychron_datetime(metadata.get("date"), metadata.get("time"))
    track = metadata.get("session") or None
    try:
        duration_value = float(metadata["duration"])
        duration = round(duration_value) if duration_value >= 0 else None
    except (KeyError, ValueError):
        duration = None
    return run_at, track, duration


def _parse_mychron_datetime(date_value: str | None, time_value: str | None) -> str | None:
    if not date_value or not time_value:
        return None
    parsed_date = None
    for date_format in ("%A, %B %d, %Y", "%B %d, %Y", "%Y-%m-%d", "%d/%m/%Y"):
        try:
            parsed_date = datetime.strptime(date_value.strip(), date_format).date()
            break
        except ValueError:
            continue
    if parsed_date is None:
        return None
    parsed_time = None
    for time_format in ("%I:%M:%S %p", "%I:%M %p", "%H:%M:%S", "%H:%M"):
        try:
            parsed_time = datetime.strptime(time_value.strip(), time_format).time()
            break
        except ValueError:
            continue
    if parsed_time is None:
        return None
    return datetime.combine(parsed_date, parsed_time).isoformat(timespec="minutes")


def mychron_metadata(relative_path_value: str | None) -> tuple[str | None, str | None, int | None]:
    try:
        path = resolve_media_path(relative_path_value)
        if not path or path.suffix.lower() != CSV_SUFFIX:
            return None, None, None
        stat = path.stat()
    except (OSError, ValueError):
        return None, None, None
    return _probe_csv_metadata(str(path), stat.st_mtime_ns, stat.st_size)


def _looks_like_import_timestamp(value: str | None, created_at: datetime | None) -> bool:
    if not value or not created_at:
        return False
    try:
        run_at = datetime.fromisoformat(value.replace("Z", "+00:00"))
        if run_at.tzinfo is None and created_at.tzinfo is not None:
            run_at = run_at.replace(tzinfo=created_at.tzinfo)
        elif run_at.tzinfo is not None and created_at.tzinfo is None:
            created_at = created_at.replace(tzinfo=run_at.tzinfo)
        return abs((run_at - created_at).total_seconds()) <= 120
    except ValueError:
        return False


def session_duration_seconds(session: KartingSession) -> int | None:
    _, _, duration = mychron_metadata(session.csv_path)
    if duration is not None:
        return duration
    return video_duration_seconds(session.video_path)


def relative_path(path: Path) -> str:
    return path.resolve().relative_to(settings.media_root.resolve()).as_posix()


def resolve_media_path(relative: str | None) -> Path | None:
    if not relative:
        return None
    if relative.startswith("imports/"):
        root = settings.import_root.resolve()
        relative = relative.removeprefix("imports/")
    else:
        root = settings.media_root.resolve()
    path = (root / relative).resolve()
    if path != root and root not in path.parents:
        raise ValueError("Le fichier doit rester dans le dossier média configuré")
    if not path.is_file():
        raise ValueError("Fichier introuvable")
    return path


def list_files(folder: Path) -> tuple[list[Path], list[Path], list[Path], list[Path]]:
    videos, osvs, csvs, gpxs = [], [], [], []
    for entry in folder.iterdir():
        if not entry.is_file() or entry.name.startswith("."):
            continue
        suffix = entry.suffix.lower()
        if suffix in VIDEO_SUFFIXES:
            videos.append(entry)
        elif suffix == OSV_SUFFIX:
            osvs.append(entry)
        elif suffix == CSV_SUFFIX:
            csvs.append(entry)
        elif suffix == GPX_SUFFIX:
            gpxs.append(entry)
    return sorted(videos), sorted(osvs), sorted(csvs), sorted(gpxs)


def serialize_session(session: KartingSession) -> dict:
    mychron_run_at, mychron_track, _ = mychron_metadata(session.csv_path)
    run_at = session.run_at
    if mychron_run_at and (not run_at or _looks_like_import_timestamp(run_at, session.created_at)):
        run_at = mychron_run_at
    track = session.track or mychron_track
    return {
        "id": session.id,
        "title": session.title,
        "folder": session.folder,
        "run_at": run_at or (session.created_at.isoformat() if session.created_at else None),
        "track": track,
        "video_path": session.video_path,
        "youtube_source_url": session.youtube_source_url,
        "main_video_source": session.main_video_source,
        "layout_id": session.layout_id,
        "overlay_layout": (
            json.loads(session.overlay_layout_json) if session.overlay_layout_json else []
        ),
        "gpx_offset_seconds": session.gpx_offset_seconds,
        "duration_seconds": session_duration_seconds(session),
        "osv_paths": json.loads(session.osv_paths or "[]"),
        "csv_path": session.csv_path,
        "gpx_path": session.gpx_path,
        "video_url": f"/api/sessions/{session.id}/video" if session.video_path else None,
        "output_url": f"/api/sessions/{session.id}/output" if session.output_path else None,
        "render_status": session.render_status,
        "render_progress": session.render_progress,
        "render_message": session.render_message,
        "youtube_status": session.youtube_status,
        "youtube_video_id": session.youtube_video_id,
        "youtube_progress": session.youtube_progress,
        "youtube_title": session.youtube_title,
        "youtube_error": session.youtube_error,
        "created_at": session.created_at.isoformat() if session.created_at else None,
        "ready_to_render": bool(
            (
                session.video_path
                if session.main_video_source == "session"
                else (
                    session.youtube_source_url
                    if session.main_video_source == "youtube"
                    else session.video_path or session.youtube_source_url
                )
            )
            and session.csv_path
            and session.osv_paths
        ),
    }
