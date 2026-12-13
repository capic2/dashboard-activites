#!/usr/bin/env bash
set -euo pipefail

if [[ $# -ne 4 ]]; then
  cat >&2 <<'USAGE'
Usage: scripts/import-local-data.sh PARAPENTE_DB KARTING_DB PARAPENTE_MEDIA_ROOT KARTING_MEDIA_ROOT

Copies the two SQLite databases into the isolated dashboard-activites data root,
selects media files referenced by Parapente flights/exports, and copies the
Karting media folder into its own directory. Existing destination databases are
never overwritten.
USAGE
  exit 2
fi

repo_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
data_root="${ACTIVITES_DATA_ROOT:-$repo_root/.local/dashboard-activites}"
parapente_db="$(realpath "$1")"
karting_db="$(realpath "$2")"
parapente_media="$(realpath "$3")"
karting_media="$(realpath "$4")"
mkdir -p "$data_root/parapente/db" "$data_root/parapente/media" \
  "$data_root/karting/data" "$data_root/karting/media"

python3 - "$parapente_db" "$data_root/parapente/db/dashboard.db" \
  "$karting_db" "$data_root/karting/data/karting.db" <<'PY'
import sqlite3
import sys
from pathlib import Path

for source_name, target_name in ((sys.argv[1], sys.argv[2]), (sys.argv[3], sys.argv[4])):
    source = Path(source_name)
    target = Path(target_name)
    if target.exists():
        raise SystemExit(f"Refusing to overwrite an existing database: {target}")
    temporary = target.with_suffix(target.suffix + ".importing")
    try:
        with sqlite3.connect(f"file:{source}?mode=ro", uri=True) as input_db:
            with sqlite3.connect(temporary) as output_db:
                input_db.backup(output_db)
        temporary.replace(target)
    finally:
        temporary.unlink(missing_ok=True)
PY

python3 - "$parapente_db" "$parapente_media" "$data_root/parapente/media" "$repo_root/apps/backend" <<'PY'
import json
import shutil
import sqlite3
import sys
from pathlib import Path

source_db, media_root, destination, backend_root = map(Path, sys.argv[1:])
media_root = media_root.resolve()
destination = destination.resolve()
backend_root = backend_root.resolve()
path_columns = {
    "flights": (
        "gpx_file_path", "video_file_path", "gopro_overlay_file_path",
        "pano_video_file_path", "youtube_telemetry_video_file_path", "gpx_source_file_path",
    ),
    "gopro_overlay_jobs": ("video_path", "gpx_path", "pip_path", "output_path", "temp_output_path"),
    "video_export_jobs": ("video_path",),
    "highlight_video_jobs": ("source_video_path", "overlay_video_path", "output_path"),
}

def flatten(value):
    if not isinstance(value, str) or not value.strip():
        return
    try:
        decoded = json.loads(value)
    except (ValueError, TypeError):
        decoded = value
    if isinstance(decoded, str):
        yield decoded
    elif isinstance(decoded, list):
        for item in decoded:
            yield from flatten(item)

def media_path(value):
    path = Path(value.strip())
    candidates = [path, media_root / path]
    for prefix in ("/app/parapente/", "/media/parapente/"):
        if str(path).startswith(prefix):
            candidates.insert(0, media_root / str(path).removeprefix(prefix))
    if not path.is_absolute():
        candidates.append(backend_root / path)
    return next((candidate.resolve() for candidate in candidates if candidate.is_file()), None)

files = set()
with sqlite3.connect(f"file:{source_db}?mode=ro", uri=True) as db:
    for table, wanted_columns in path_columns.items():
        columns = {row[1] for row in db.execute(f'PRAGMA table_info("{table}")')}
        selected = [name for name in wanted_columns if name in columns]
        if not selected:
            continue
        query = f'SELECT {", ".join(chr(34) + name + chr(34) for name in selected)} FROM "{table}"'
        for row in db.execute(query):
            for cell in row:
                for candidate in flatten(cell):
                    matched = media_path(candidate)
                    if matched and matched.is_relative_to(media_root):
                        files.add(matched)

for source in sorted(files):
    target = destination / source.relative_to(media_root)
    target.parent.mkdir(parents=True, exist_ok=True)
    if not target.exists():
        shutil.copy2(source, target)
print(f"Copied {len(files)} referenced Parapente media files into the isolated data root.")
PY

if [[ -n "$(find "$data_root/karting/media" -mindepth 1 -maxdepth 1 -print -quit)" ]]; then
  echo "Refusing to overwrite existing Karting media in $data_root/karting/media" >&2
  exit 1
fi
rsync -a --info=progress2 "$karting_media/" "$data_root/karting/media/"
printf 'Imported database copies and Karting media into %s\n' "$data_root"
