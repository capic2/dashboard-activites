from __future__ import annotations

import importlib.util
import json
import math
import os
import shutil
import signal
import subprocess
import sys
import tempfile
import time
import xml.etree.ElementTree as ET
from datetime import timedelta
from pathlib import Path, PurePosixPath

from sqlalchemy import select

from rq import get_current_job

from .config import settings
from .database import SessionLocal
from .media import resolve_media_path
from .models import GlobalOverlayLayout, KartingSession, MediaYoutubeUpload
from .overlay_layout import overlay_layout_xml, validate_overlay_layout, video_role_key
from .queueing import redis_connection, youtube_queue
from .youtube import upload_media_video, upload_video
from .youtube import download_cookies, youtube_video_id
from .timeutils import format_gpx_datetime, parse_gpx_datetime
from .gpx_merge import merge_gpx_extensions


def _apply_gpx_offset(path: Path, offset_seconds: float) -> None:
    if not offset_seconds:
        return
    tree = ET.parse(path)
    for element in tree.iter():
        if element.tag.endswith("time") and element.text:
            try:
                value = parse_gpx_datetime(element.text)
                element.text = format_gpx_datetime(value + timedelta(seconds=offset_seconds))
            except ValueError:
                continue
    tree.write(path, encoding="utf-8", xml_declaration=True)


def _set_render(
    session_id: str,
    status: str,
    progress: int,
    message: str | None = None,
    output: str | None = None,
):
    with SessionLocal() as db:
        session = db.get(KartingSession, session_id)
        if session:
            session.render_status = status
            session.render_progress = progress
            session.render_message = message
            if output is not None:
                session.output_path = output
            db.commit()


def _read_log_tail(path: Path, limit: int) -> str:
    try:
        with path.open("rb") as log:
            log.seek(0, os.SEEK_END)
            log.seek(max(0, log.tell() - limit * 4))
            return log.read().decode("utf-8", errors="replace")[-limit:]
    except FileNotFoundError:
        return ""


def _pip_role_anchor(session_video_path: str | None, session_youtube_url: str | None) -> str | None:
    if session_video_path:
        return session_video_path
    video_id = youtube_video_id(session_youtube_url)
    if not video_id:
        return None
    with SessionLocal() as db:
        source_path = db.scalars(
            select(MediaYoutubeUpload.source_path)
            .where(MediaYoutubeUpload.youtube_video_id == video_id)
            .order_by(MediaYoutubeUpload.created_at.desc())
        ).first()
    return source_path


def _resolve_pip_role_video(
    session_video_path: str | None,
    role: str,
    source_kind: str,
    session_youtube_url: str | None,
) -> Path | str | None:
    anchor = _pip_role_anchor(session_video_path, session_youtube_url)
    if not anchor:
        return None
    anchor_parent = PurePosixPath(anchor).parent
    if source_kind == "file":
        root = settings.media_root.resolve()
        folder = (root / Path(anchor_parent.as_posix())).resolve()
        if folder != root and root not in folder.parents:
            return None
        if not folder.is_dir():
            return None
        matches = sorted(
            path
            for path in folder.iterdir()
            if path.is_file()
            and not path.is_symlink()
            and path.suffix.lower() in {".mp4", ".mov", ".m4v"}
            and video_role_key(path.name) == role
        )
        if len(matches) != 1:
            return None
        relative = (anchor_parent / matches[0].name).as_posix()
        return resolve_media_path(relative)

    with SessionLocal() as db:
        uploads = db.execute(
            select(MediaYoutubeUpload.source_path, MediaYoutubeUpload.youtube_video_id)
            .where(
                MediaYoutubeUpload.status == "uploaded",
                MediaYoutubeUpload.youtube_video_id.is_not(None),
            )
            .order_by(MediaYoutubeUpload.created_at.desc())
        ).all()
    for upload in uploads:
        source_path = PurePosixPath(upload.source_path)
        if source_path.parent == anchor_parent and video_role_key(source_path.name) == role:
            return f"https://www.youtube.com/watch?v={upload.youtube_video_id}"
    return None


def _resolve_legacy_youtube_source(
    session_video_path: str | None,
    video_id: str,
    session_youtube_url: str | None,
) -> str | None:
    anchor = _pip_role_anchor(session_video_path, session_youtube_url)
    if not anchor:
        return None
    anchor_parent = PurePosixPath(anchor).parent
    with SessionLocal() as db:
        source_path = db.scalars(
            select(MediaYoutubeUpload.source_path)
            .where(
                MediaYoutubeUpload.youtube_video_id == video_id,
                MediaYoutubeUpload.status == "uploaded",
            )
            .order_by(MediaYoutubeUpload.created_at.desc())
        ).first()
    if source_path and PurePosixPath(source_path).parent == anchor_parent:
        return f"https://www.youtube.com/watch?v={video_id}"
    return None


def _run_cancellable_process(
    command: list[str],
    *,
    cancel_key: str,
    log_path: Path,
    cancelled_message: str,
    failure_message: str,
    append_log: bool = False,
    cwd: Path | None = None,
) -> None:
    with log_path.open("a" if append_log else "w", encoding="utf-8") as log:
        process = subprocess.Popen(
            command,
            stdout=log,
            stderr=subprocess.STDOUT,
            start_new_session=True,
            cwd=cwd,
        )
        try:
            while process.poll() is None:
                if redis_connection().exists(cancel_key):
                    raise InterruptedError(cancelled_message)
                time.sleep(1)
        except BaseException:
            try:
                os.killpg(process.pid, signal.SIGTERM)
            except ProcessLookupError:
                pass
            try:
                process.wait(timeout=10)
            except subprocess.TimeoutExpired:
                pass
            try:
                os.killpg(process.pid, signal.SIGKILL)
            except ProcessLookupError:
                pass
            process.wait()
            raise

    if process.returncode != 0:
        tail = _read_log_tail(log_path, 1200)
        raise RuntimeError(f"{failure_message}: {tail}")


def _remux_video(source: Path, destination: Path, cancel_key: str, log_path: Path) -> None:
    ffmpeg = shutil.which("ffmpeg") or "ffmpeg"
    command = [
        ffmpeg,
        "-y",
        "-i",
        str(source),
        "-map",
        "0",
        "-c",
        "copy",
        "-movflags",
        "+faststart",
        str(destination),
    ]
    try:
        _run_cancellable_process(
            command,
            cancel_key=cancel_key,
            log_path=log_path,
            cancelled_message="Rendu annulé pendant la copie de la vidéo",
            failure_message="Impossible de convertir la vidéo en MP4",
        )
    except RuntimeError:
        destination.unlink(missing_ok=True)
        _run_cancellable_process(
            [
                ffmpeg,
                "-y",
                "-i",
                str(source),
                "-map",
                "0:v:0",
                "-map",
                "0:a?",
                "-c:v",
                "libx264",
                "-preset",
                "veryfast",
                "-crf",
                "18",
                "-c:a",
                "aac",
                "-movflags",
                "+faststart",
                str(destination),
            ],
            cancel_key=cancel_key,
            log_path=log_path,
            cancelled_message="Rendu annulé pendant la conversion de la vidéo",
            failure_message="Impossible de convertir la vidéo en MP4",
        )


def _probe_video(source: Path, cancel_key: str, timeout_seconds: int = 60) -> dict:
    process = subprocess.Popen(
        [
            shutil.which("ffprobe") or "ffprobe",
            "-v",
            "error",
            "-select_streams",
            "v:0",
            "-show_entries",
            "stream=width,height:stream_tags=rotate:stream_side_data=rotation",
            "-of",
            "json",
            str(source),
        ],
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        text=True,
        start_new_session=True,
    )
    deadline = time.monotonic() + timeout_seconds
    try:
        while True:
            if redis_connection().exists(cancel_key):
                raise InterruptedError("Rendu annulé pendant l’analyse de la vidéo PiP")
            try:
                stdout, stderr = process.communicate(timeout=1)
                break
            except subprocess.TimeoutExpired:
                if time.monotonic() >= deadline:
                    raise TimeoutError("Analyse ffprobe trop longue") from None
    except BaseException:
        if process.poll() is None:
            os.killpg(process.pid, signal.SIGTERM)
            try:
                process.communicate(timeout=10)
            except subprocess.TimeoutExpired:
                os.killpg(process.pid, signal.SIGKILL)
                process.communicate()
        raise
    if process.returncode != 0:
        raise RuntimeError(f"Impossible d’analyser la vidéo PiP: {stderr[-500:]}")
    return json.loads(stdout)


def _download_youtube_video(url: str, output_dir: Path, cancel_key: str, prefix: str) -> Path:
    video_id = youtube_video_id(url)
    if not video_id:
        raise RuntimeError("L’URL YouTube de la session n’est pas valide")
    download_pattern = output_dir / f"{prefix}.%(ext)s"
    cookies = download_cookies()
    cookie_fd, cookie_path_value = tempfile.mkstemp(
        prefix="karting-youtube-cookies-", suffix=".txt"
    )
    os.close(cookie_fd)
    cookie_path = Path(cookie_path_value)
    command = [
        "yt-dlp",
        "--no-playlist",
        "--format",
        "bestvideo[ext=mp4]+bestaudio[ext=m4a]/best[ext=mp4]",
        "--merge-output-format",
        "mp4",
        "--recode-video",
        "mp4",
        "--output",
        str(download_pattern),
    ]
    if cookies:
        command.extend(["--cookies", str(cookie_path)])
    command.append(f"https://www.youtube.com/watch?v={video_id}")
    download_log = output_dir / f"{prefix}.log"
    try:
        if cookies:
            cookie_path.write_bytes(cookies)
        _run_cancellable_process(
            command,
            cancel_key=cancel_key,
            log_path=download_log,
            cancelled_message="Rendu annulé pendant le téléchargement YouTube",
            failure_message="Impossible de télécharger la vidéo YouTube",
        )
    finally:
        cookie_path.unlink(missing_ok=True)
    matches = sorted(output_dir.glob(f"{prefix}.*"))
    downloaded_video = next((path for path in matches if path.suffix.lower() == ".mp4"), None)
    if not downloaded_video:
        detail = _read_log_tail(download_log, 500)
        raise RuntimeError(f"Impossible de télécharger la vidéo YouTube: {detail}")
    return downloaded_video


def _render_pip_video(
    main_video: Path,
    pip_video: Path,
    output_video: Path,
    pip_item: dict,
    offset_seconds: float,
    cancel_key: str,
    log_path: Path,
) -> None:
    width = min(max(int(pip_item["width"]), 48), 900)
    height = min(max(int(pip_item["height"]), 24), 360)
    x = min(max(int(pip_item["x"]), 0), 1920 - width)
    y = min(max(int(pip_item["y"]), 0), 1080 - height)
    stream = _probe_video(main_video, cancel_key)["streams"][0]
    frame_width = int(stream["width"])
    frame_height = int(stream["height"])
    side_data = stream.get("side_data_list", [])
    rotation = next(
        (float(data["rotation"]) for data in side_data if "rotation" in data),
        float(stream.get("tags", {}).get("rotate", 0)),
    )
    if round(rotation) % 180:
        frame_width, frame_height = frame_height, frame_width
    pip_width = max(2, round(frame_width * width / 1920) // 2 * 2)
    pip_height = max(2, round(frame_height * height / 1080) // 2 * 2)
    pip_offset = (
        float(offset_seconds)
        if pip_item.get("apply_offset") is not False and math.isfinite(float(offset_seconds))
        else 0.0
    )
    offset_filter = f"+({pip_offset:.6f})/TB" if pip_offset else ""
    filter_graph = (
        f"[1:v]setpts=PTS-STARTPTS{offset_filter},"
        f"scale={pip_width}:{pip_height}:"
        "force_original_aspect_ratio=decrease,"
        f"pad={pip_width}:{pip_height}:(ow-iw)/2:(oh-ih)/2:color=black@0,"
        "format=rgba[pip];"
        f"[0:v][pip]overlay=x=main_w*{x}/1920:y=main_h*{y}/1080:"
        "eof_action=pass:shortest=0[vout]"
    )
    command = [
        shutil.which("ffmpeg") or "ffmpeg",
        "-y",
        "-i",
        str(main_video),
        "-i",
        str(pip_video),
        "-filter_complex",
        filter_graph,
        "-map",
        "[vout]",
        "-map",
        "0:a?",
        "-c:v",
        "libx264",
        "-preset",
        "veryfast",
        "-crf",
        "18",
        "-c:a",
        "copy",
        "-movflags",
        "+faststart",
        str(output_video.with_name(f"{output_video.stem}.pip.tmp.mp4")),
    ]
    temporary_output = output_video.with_name(f"{output_video.stem}.pip.tmp.mp4")
    try:
        _run_cancellable_process(
            command,
            cancel_key=cancel_key,
            log_path=log_path,
            cancelled_message="Rendu annulé pendant l’incrustation PiP",
            failure_message="L’incrustation PiP a échoué",
            append_log=True,
        )
        if not temporary_output.is_file() or temporary_output.stat().st_size == 0:
            raise RuntimeError("L’incrustation PiP n’a pas produit de vidéo")
        if redis_connection().exists(cancel_key):
            raise InterruptedError("Rendu annulé pendant l’incrustation PiP")
        os.replace(temporary_output, output_video)
    finally:
        temporary_output.unlink(missing_ok=True)


def render_overlay(session_id: str) -> str:
    cancel_key = f"karting:cancel-render:{session_id}"
    try:
        return _render_overlay(session_id)
    except InterruptedError as exc:
        _set_render(session_id, "cancelled", 0, str(exc))
        with SessionLocal() as db:
            session = db.get(KartingSession, session_id)
            if session and session.publish_after_render:
                session.publish_after_render = False
                session.youtube_status = "cancelled"
                session.youtube_error = None
                db.commit()
        raise
    except Exception as exc:
        _set_render(session_id, "failed", 0, str(exc)[:500])
        with SessionLocal() as db:
            session = db.get(KartingSession, session_id)
            if session and session.publish_after_render:
                session.publish_after_render = False
                session.youtube_status = "failed"
                session.youtube_error = f"Échec de l’export avant publication : {str(exc)}"[:1000]
                db.commit()
        raise
    finally:
        redis_connection().delete(cancel_key)
        for prefix in ("youtube-source", "pip-youtube-source"):
            for source_file in (settings.output_root / session_id).glob(f"{prefix}.*"):
                source_file.unlink(missing_ok=True)
        (settings.output_root / session_id / f"layout-{session_id}.xml").unlink(missing_ok=True)


def _render_overlay(session_id: str) -> str:
    job = get_current_job()
    job_id = job.id if job else ""
    redis = redis_connection()
    cancel_key = f"karting:cancel-render:{session_id}"
    output_dir = settings.output_root / session_id
    output_dir.mkdir(parents=True, exist_ok=True)
    temp_gpx = output_dir / "mychron-session.gpx"
    custom_layout_path: Path | None = None
    base_output_file: Path | None = None
    log_path = output_dir / "render.log"

    with SessionLocal() as db:
        session = db.get(KartingSession, session_id)
        if not session:
            raise RuntimeError("Session introuvable")
        global_layout = db.get(GlobalOverlayLayout, "default")
        main_video_source = session.main_video_source or (
            global_layout.main_video_source if global_layout else "auto"
        )
        local_video = resolve_media_path(session.video_path) if session.video_path else None
        session_video_path = session.video_path
        session_youtube_url = session.youtube_source_url
        video = local_video if main_video_source in {"auto", "session"} else None
        youtube_source_url = (
            session.youtube_source_url
            if main_video_source == "youtube" or (main_video_source == "auto" and not video)
            else None
        )
        has_session_layout = bool(session.overlay_layout_json)
        layout_name = (
            session.layout_id
            if has_session_layout
            else (global_layout.layout_id if global_layout else session.layout_id)
        )
        overlay_layout = (
            json.loads(session.overlay_layout_json)
            if has_session_layout
            else (json.loads(global_layout.overlay_layout_json) if global_layout else [])
        )
        if overlay_layout:
            overlay_layout = validate_overlay_layout(overlay_layout)
        gpx_offset_seconds = session.gpx_offset_seconds
        csv_file = resolve_media_path(session.csv_path)
        osv_paths = json.loads(session.osv_paths or "[]")
        osv_file = resolve_media_path(osv_paths[0] if osv_paths else None)
        external_gpx_file = resolve_media_path(session.gpx_path) if session.gpx_path else None
        session.render_status = "processing"
        session.render_progress = 5
        session.render_message = "Préparation des données MyChron"
        if job_id:
            session.render_message = f"Job {job_id} · Préparation des données MyChron"
        session.output_path = None
        db.commit()

    downloaded_video = None
    if youtube_source_url:
        _set_render(session_id, "processing", 3, "Téléchargement de la vidéo YouTube")
        downloaded_video = _download_youtube_video(
            youtube_source_url, output_dir, cancel_key, "youtube-source"
        )
        video = downloaded_video
    if not video or video.suffix.lower() not in {".mp4", ".mov", ".m4v"}:
        raise RuntimeError("Associez une vidéo YouTube ou un fichier MP4/MOV")
    if not csv_file or not osv_file:
        raise RuntimeError("Associez un CSV MyChron et au moins un fichier OSV")
    main_video_kind = "youtube" if downloaded_video else "file"

    pip_item = next(
        (
            item
            for item in overlay_layout
            if isinstance(item, dict)
            and item.get("type") == "pip"
            and item.get("visible") is not False
        ),
        None,
    )
    pip_video = None
    if pip_item:
        pip_source = pip_item.get("source") or "file:role:arriere"
        role_source = ":role:" in pip_source
        source_kind, source_value = (
            pip_source.split(":role:", 1) if role_source else pip_source.split(":", 1)
        )
        if source_kind == "file":
            if role_source:
                pip_video = _resolve_pip_role_video(
                    session_video_path, source_value, "file", session_youtube_url
                )
            elif source_value in {"face", "pilote", "vol"}:
                pip_video = local_video
        elif source_kind == "youtube":
            if role_source:
                resolved_source = _resolve_pip_role_video(
                    session_video_path, source_value, "youtube", session_youtube_url
                )
                pip_source_url = str(resolved_source) if resolved_source else None
            elif source_value in {"face", "pilote", "vol"}:
                pip_source_url = session_youtube_url
            else:
                pip_source_url = _resolve_legacy_youtube_source(
                    session_video_path, source_value, session_youtube_url
                )
            same_as_main_video = pip_source_url is not None and youtube_video_id(
                pip_source_url
            ) == youtube_video_id(session_youtube_url or "")
            if same_as_main_video and downloaded_video:
                pip_video = downloaded_video
            elif pip_source_url:
                _set_render(session_id, "processing", 8, "Téléchargement de la vidéo PiP")
                pip_video = _download_youtube_video(
                    pip_source_url, output_dir, cancel_key, "pip-youtube-source"
                )
        if not pip_video:
            raise RuntimeError("La vidéo choisie pour le widget PiP est indisponible")

    converter_path = settings.overlay_root / "mychron_to_gpx.py"
    layout_path = Path(__file__).parent / "layouts" / layout_name
    if overlay_layout:
        custom_layout_path = output_dir / f"layout-{session_id}.xml"
        custom_layout_path.write_bytes(overlay_layout_xml(overlay_layout))
        layout_path = custom_layout_path
    if not converter_path.is_file() or not layout_path.is_file():
        raise RuntimeError(f"Outil GoPro karting introuvable dans {settings.overlay_root}")
    spec = importlib.util.spec_from_file_location("karting_mychron_converter", converter_path)
    if spec is None or spec.loader is None:
        raise RuntimeError("Impossible de charger le convertisseur MyChron")
    module = importlib.util.module_from_spec(spec)
    sys.modules[spec.name] = module
    spec.loader.exec_module(module)

    try:
        _, point_count = module.mychron_to_gpx(str(csv_file), str(temp_gpx), osv_file=str(osv_file))
        if not temp_gpx.is_file() or not point_count:
            raise RuntimeError("Le CSV MyChron n’a pas produit de points GPX")
        if external_gpx_file:
            merge_gpx_extensions(temp_gpx, external_gpx_file)
        _apply_gpx_offset(temp_gpx, gpx_offset_seconds)
        if redis.exists(cancel_key):
            raise InterruptedError("Rendu annulé")

        _set_render(session_id, "processing", 12, "Incrustation des données karting")
        output_file = output_dir / f"{video.stem}-karting.mp4"
        render_target = output_file
        if pip_video and pip_item:
            base_output_file = output_dir / f"{video.stem}-karting-base.mp4"
            render_target = base_output_file
        has_renderable_items = not overlay_layout or any(
            isinstance(item, dict)
            and item.get("visible") is not False
            and item.get("type", "widget") != "pip"
            for item in overlay_layout
        )
        if has_renderable_items:
            executable = (
                shutil.which("gopro-dashboard.py")
                or "/opt/gopro-overlay/venv/bin/gopro-dashboard.py"
            )
            command = [
                executable,
                "--use-gpx-only",
                "--overlay-size",
                "1920x1080",
                "--gpx",
                str(temp_gpx),
                "--layout",
                "xml",
                "--layout-xml",
                str(layout_path),
                str(video),
                str(render_target),
            ]
            _run_cancellable_process(
                command,
                cancel_key=cancel_key,
                log_path=log_path,
                cancelled_message="Rendu annulé",
                failure_message="L’incrustation a échoué",
                cwd=settings.overlay_root,
            )
        else:
            _remux_video(video, render_target, cancel_key, log_path)
        if not render_target.is_file() or render_target.stat().st_size == 0:
            raise RuntimeError("Le rendu n’a pas créé de fichier vidéo")
        if pip_video and pip_item and base_output_file:
            _set_render(session_id, "processing", 85, "Incrustation du widget PiP")
            _render_pip_video(
                base_output_file,
                pip_video,
                output_file,
                pip_item,
                (
                    gpx_offset_seconds
                    if main_video_kind == "youtube"
                    and str(pip_item.get("source", "file:role:arriere")).startswith("file:")
                    else (
                        -gpx_offset_seconds
                        if main_video_kind == "file"
                        and str(pip_item.get("source", "file:role:arriere")).startswith("youtube:")
                        else 0.0
                    )
                ),
                cancel_key,
                log_path,
            )
            base_output_file.unlink(missing_ok=True)
        if not output_file.is_file() or output_file.stat().st_size == 0:
            raise RuntimeError("Le rendu n’a pas créé de fichier vidéo")
        if redis.exists(cancel_key):
            raise InterruptedError("Rendu annulé")
        relative_output = output_file.relative_to(settings.output_root).as_posix()
        _set_render(session_id, "completed", 100, "Vidéo prête pour YouTube", relative_output)
        with SessionLocal() as db:
            session = db.get(KartingSession, session_id)
            should_publish = bool(session and session.publish_after_render)
            if should_publish and session:
                session.publish_after_render = False
                session.youtube_status = "queued"
                session.youtube_progress = 0
                db.commit()
        if should_publish:
            try:
                upload_job_id = f"karting-youtube-{session_id}-{int(time.time())}"
                with SessionLocal() as db:
                    session = db.get(KartingSession, session_id)
                    if session:
                        session.youtube_job_id = upload_job_id
                        db.commit()
                youtube_queue().enqueue(
                    "app.tasks.upload_to_youtube",
                    session_id,
                    job_id=upload_job_id,
                    result_ttl=86400,
                )
            except Exception as exc:
                with SessionLocal() as db:
                    session = db.get(KartingSession, session_id)
                    if session:
                        session.youtube_status = "failed"
                        session.youtube_error = (
                            f"Impossible de mettre l’envoi YouTube en file: {exc}"[:1000]
                        )
                        session.publish_after_render = False
                        db.commit()
        if downloaded_video:
            downloaded_video.unlink(missing_ok=True)
        if custom_layout_path:
            custom_layout_path.unlink(missing_ok=True)
        return relative_output
    except Exception:
        if base_output_file:
            base_output_file.unlink(missing_ok=True)
        if custom_layout_path:
            custom_layout_path.unlink(missing_ok=True)
        raise


def upload_to_youtube(session_id: str) -> str:
    try:
        upload_video(session_id)
        with SessionLocal() as db:
            session = db.get(KartingSession, session_id)
            return session.youtube_video_id if session else ""
    except Exception as exc:
        with SessionLocal() as db:
            session = db.get(KartingSession, session_id)
            if session:
                if str(exc) == "Téléversement annulé":
                    session.youtube_status = "cancelled"
                else:
                    session.youtube_status = "failed"
                session.youtube_error = (
                    None if session.youtube_status == "cancelled" else str(exc)[:1000]
                )
                db.commit()
        redis_connection().delete(f"karting:cancel-upload:{session_id}")
        raise


def upload_media_video_to_youtube(upload_id: str) -> str:
    with SessionLocal() as db:
        upload = db.get(MediaYoutubeUpload, upload_id)
        if not upload:
            raise RuntimeError("Envoi média introuvable")
        upload.status = "uploading"
        upload.error = None
        db.commit()
        source_path = upload.source_path
        title = upload.title
        description = upload.description
        privacy = upload.privacy
        existing_video_id = upload.youtube_video_id
    try:
        source = resolve_media_path(source_path) if not existing_video_id else None
        if not existing_video_id and (not source or source.suffix.lower() != ".mp4"):
            raise RuntimeError("Le fichier MP4 source est introuvable")

        def update_progress(value: int) -> None:
            with SessionLocal() as db:
                row = db.get(MediaYoutubeUpload, upload_id)
                if row:
                    row.progress = value
                    db.commit()

        def save_uploaded_video(video_id: str) -> None:
            with SessionLocal() as db:
                row = db.get(MediaYoutubeUpload, upload_id)
                if row:
                    row.youtube_video_id = video_id
                    db.commit()

        video_id = upload_media_video(
            source,
            title,
            description,
            privacy,
            update_progress,
            save_uploaded_video,
            existing_video_id,
        )
        with SessionLocal() as db:
            row = db.get(MediaYoutubeUpload, upload_id)
            if row:
                row.status = "uploaded"
                row.progress = 100
                row.youtube_video_id = video_id
                row.error = None
                db.commit()
        return video_id
    except Exception as exc:
        with SessionLocal() as db:
            row = db.get(MediaYoutubeUpload, upload_id)
            if row:
                row.status = "failed"
                row.error = str(exc)[:1000]
                db.commit()
        raise
