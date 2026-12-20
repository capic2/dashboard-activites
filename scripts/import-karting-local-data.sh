#!/usr/bin/env bash
set -euo pipefail

if [[ $# -ne 2 ]]; then
  cat >&2 <<'USAGE'
Usage: scripts/import-karting-local-data.sh KARTING_DB KARTING_MEDIA_ROOT

Copies the Karting database and media into the local data root. Existing data
is rejected unless a previous import of these exact sources is incomplete.
USAGE
  exit 2
fi

repo_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
karting_db="$(realpath -m "$1")"
karting_media="$(realpath -m "$2")"
if [[ ! -f "$karting_db" ]]; then
  echo "Karting database is not a regular file: $karting_db" >&2
  exit 1
fi
if [[ ! -d "$karting_media" ]]; then
  echo "Karting media source is not a directory: $karting_media" >&2
  exit 1
fi
compose_environment="$(cd "$repo_root" && docker compose config --environment 2>/dev/null)" || {
  echo "Cannot resolve the local data paths without Docker Compose." >&2
  exit 1
}
if ! python3 - "$repo_root/.env" <<'PY'
import re
import sys
from pathlib import Path

env_file = Path(sys.argv[1])
assignment = re.compile(r"^\s*(?:export\s+)?[A-Za-z_][A-Za-z0-9_]*\s*=(.*)$")
for line in env_file.read_text().splitlines() if env_file.exists() else ():
    match = assignment.match(line)
    if not match:
        continue
    value = match.group(1).lstrip()
    if value[:1] not in {"'", '"'}:
        continue
    quote = value[0]
    escaped = False
    closed = False
    for char in value[1:]:
        if escaped:
            escaped = False
        elif char == "\\":
            escaped = True
        elif char == quote:
            closed = True
            break
    if not closed:
        sys.exit(1)
PY
then
  echo "Cannot safely read multiline values from .env; use single-line values." >&2
  exit 1
fi

read_compose_value() {
  local key="$1" line
  while IFS= read -r line || [[ -n "$line" ]]; do
    if [[ "$line" == "$key"=* ]]; then
      printf '%s' "${line#*=}"
      return 0
    fi
  done <<< "$compose_environment"
  return 1
}

data_root="${ACTIVITES_DATA_ROOT:-$(read_compose_value ACTIVITES_DATA_ROOT || true)}"
data_root="${data_root:-$repo_root/.local/dashboard-activites}"
if [[ "$data_root" != /* ]]; then data_root="$repo_root/$data_root"; fi
target_db="$data_root/karting/data/karting.db"
target_media="${KARTING_MEDIA_HOST_DIR:-$(read_compose_value KARTING_MEDIA_HOST_DIR || true)}"
target_media="${target_media:-$data_root/karting/media}"
if [[ "$target_media" != /* ]]; then target_media="$repo_root/$target_media"; fi
target_media="$(realpath -m "$target_media")"
target_db_parent="$(realpath -m "$(dirname "$target_db")")"
marker="$data_root/karting/.karting-import-in-progress"
lock_file="$data_root/karting/.karting-import.lock"

if [[ "$karting_media" == "/" || "$target_media" == "$karting_media" || "$target_media" == "$karting_media/"* || "$karting_media" == "$target_media/"* ]]; then
  echo "Karting media source and destination must be separate, non-nested directories." >&2
  exit 1
fi
if [[ "$target_db" == "$target_media"/* || "$target_media" == "$target_db_parent" || "$target_media" == "$target_db_parent/"* ]]; then
  echo "Karting media destination must not contain or replace the database directory." >&2
  exit 1
fi

umask 077
mkdir -p "$(dirname "$target_db")" "$target_media"
exec 9>"$lock_file"
if ! flock -n 9; then
  echo "Another Karting import is already running." >&2
  exit 1
fi

source_hash="$(sha256sum "$karting_db" | cut -d' ' -f1)"
published_hash=""
if [[ -f "$marker" ]]; then
  mapfile -t marker_values < "$marker"
  previous_db="${marker_values[0]:-}"
  previous_media="${marker_values[1]:-}"
  previous_target_media="${marker_values[2]:-}"
  previous_source_hash="${marker_values[3]:-}"
  published_hash="${marker_values[4]:-}"
  if [[ "$previous_db" != "$karting_db" || "$previous_media" != "$karting_media" || "$previous_target_media" != "$target_media" || ( "$previous_source_hash" != "$source_hash" && -z "$published_hash" ) ]]; then
    echo "An incomplete Karting import uses different sources; refusing to continue." >&2
    exit 1
  fi
  if [[ -n "$published_hash" && -f "$target_db" ]] && [[ "$(sha256sum "$target_db" | cut -d' ' -f1)" != "$published_hash" ]]; then
    echo "The partially imported Karting database was changed after publication." >&2
    exit 1
  fi
  if [[ -f "$target_db" && -z "$published_hash" ]]; then
    echo "The incomplete import has an unverified database; refusing to replace it." >&2
    exit 1
  fi
else
  if [[ -e "$target_db" ]]; then
    echo "Refusing to overwrite an existing Karting database: $target_db" >&2
    exit 1
  fi
  if [[ -n "$(find "$target_media" -mindepth 1 -maxdepth 1 -print -quit)" ]]; then
    echo "Refusing to overwrite existing Karting media in $target_media" >&2
    exit 1
  fi
  printf '%s\n%s\n%s\n%s\n' "$karting_db" "$karting_media" "$target_media" "$source_hash" > "$marker"
fi

if [[ ! -f "$target_db" ]]; then
  temporary="$target_db.importing.$$"
  trap 'rm -f "$temporary"' EXIT
  python3 - "$karting_db" "$temporary" <<'PY'
import sqlite3
import sys
from pathlib import Path

source = Path(sys.argv[1])
target = Path(sys.argv[2])
with sqlite3.connect(source.as_uri() + "?mode=ro", uri=True) as input_db:
    with sqlite3.connect(target) as output_db:
        input_db.backup(output_db)
PY
  staged_hash="$(sha256sum "$temporary" | cut -d' ' -f1)"
  marker_temp="$marker.tmp.$$"
  umask 077
  printf '%s\n%s\n%s\n%s\n%s\n' "$karting_db" "$karting_media" "$target_media" "$source_hash" "$staged_hash" > "$marker_temp"
  mv "$marker_temp" "$marker"
  mv "$temporary" "$target_db"
  published_hash="$staged_hash"
  trap - EXIT
fi

if [[ -z "$published_hash" ]]; then
  echo "Karting import marker is missing the staged database checksum." >&2
  exit 1
fi

rsync -a --info=progress2 "$karting_media/" "$target_media/"
rm "$marker"
printf 'Imported Karting database and media into %s/karting\n' "$data_root"
