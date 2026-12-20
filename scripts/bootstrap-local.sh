#!/usr/bin/env bash
set -euo pipefail

repo_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
env_file="$repo_root/.env"
data_root="$repo_root/.local/dashboard-activites"
compose_environment=""

if [[ -f "$env_file" ]]; then
  if ! compose_environment="$(cd "$repo_root" && docker compose config --environment 2>/dev/null)"; then
    echo "Cannot safely resolve the existing .env without Docker Compose; leaving it unchanged." >&2
    exit 1
  fi
fi

if [[ -f "$env_file" ]] && ! python3 - "$env_file" <<'PY'
import re
import sys
from pathlib import Path

assignment = re.compile(r"^\s*(?:export\s+)?[A-Za-z_][A-Za-z0-9_]*\s*=(.*)$")
for line in Path(sys.argv[1]).read_text().splitlines():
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

read_env_value() {
  local key="$1" line
  [[ -f "$env_file" ]] || return 1
  while IFS= read -r line || [[ -n "$line" ]]; do
    if [[ "$line" == "$key"=* ]]; then
      printf '%s' "${line#*=}"
      return 0
    fi
  done <<< "$compose_environment"
  return 1
}

parapente_db_host_dir="${PARAPENTE_DB_HOST_DIR:-$(read_env_value PARAPENTE_DB_HOST_DIR || true)}"
parapente_db_host_dir="${parapente_db_host_dir:-/home/capic/docker-data/dashboard-parapente/db}"
parapente_media_host_dir="${PARAPENTE_MEDIA_HOST_DIR:-$(read_env_value PARAPENTE_MEDIA_HOST_DIR || true)}"
parapente_media_host_dir="${parapente_media_host_dir:-/media/nas/DS211_Synology_2/parapente}"
if [[ "$parapente_db_host_dir" != /* ]]; then
  parapente_db_host_dir="$repo_root/$parapente_db_host_dir"
fi
if [[ "$parapente_media_host_dir" != /* ]]; then
  parapente_media_host_dir="$repo_root/$parapente_media_host_dir"
fi
if [[ "$parapente_db_host_dir$parapente_media_host_dir" == *'$'* ]]; then
  echo "Parapente paths containing '$' are not supported by both Compose and native development." >&2
  exit 1
fi
source_db="$parapente_db_host_dir/dashboard.db"
karting_database_dir="${KARTING_DATABASE_DIR:-$(read_env_value KARTING_DATABASE_DIR || true)}"
karting_database_dir="${karting_database_dir:-/home/capic/docker-data/dashboard-karting/db}"
if [[ "$karting_database_dir" != /* ]]; then
  karting_database_dir="$repo_root/$karting_database_dir"
fi
karting_source_db="$karting_database_dir/karting.db"

if [[ ! -f "$source_db" ]]; then
  echo "Historical Parapente database not found: $source_db" >&2
  exit 1
fi
if [[ ! -f "$karting_source_db" ]]; then
  echo "Historical Karting database not found: $karting_source_db" >&2
  exit 1
fi
if [[ ! -d "$parapente_media_host_dir" ]]; then
  echo "Historical Parapente media directory not found: $parapente_media_host_dir" >&2
  exit 1
fi

admin_email="${ACTIVITES_ADMIN_EMAIL:-$(read_env_value ACTIVITES_ADMIN_EMAIL || true)}"
admin_email="${admin_email:-admin@localhost}"
admin_password="${ACTIVITES_ADMIN_PASSWORD:-$(read_env_value ACTIVITES_ADMIN_PASSWORD || true)}"
admin_password="${admin_password:-$(openssl rand -base64 30)}"
if [[ ! -f "$env_file" ]]; then
  cat > "$env_file" <<ENV
ENVIRONMENT=development
ACTIVITES_DATA_ROOT=$data_root
ACTIVITES_BIND_IP=127.0.0.1
ACTIVITES_API_PORT=18000
ACTIVITES_PARAPENTE_PORT=15173
ACTIVITES_KARTING_PORT=15174
PARAPENTE_DB_HOST_DIR=$parapente_db_host_dir
PARAPENTE_MEDIA_HOST_DIR=$parapente_media_host_dir
KARTING_DATABASE_DIR=$karting_database_dir
ACTIVITES_ADMIN_EMAIL=admin@localhost
ACTIVITES_ADMIN_PASSWORD=replace-me
ACTIVITES_JWT_SECRET=$(openssl rand -hex 48)
BACKEND_ADMIN_EMAIL=
BACKEND_ADMIN_PASSWORD=
PARAPENTE_ADMIN_EMAIL=
PARAPENTE_ADMIN_PASSWORD=
BACKEND_JWT_SECRET=\${ACTIVITES_JWT_SECRET}
BACKEND_METRICS_TOKEN=$(openssl rand -hex 32)
BACKEND_WEATHERAPI_KEY=local-development-placeholder
BACKEND_DATABASE_URL=sqlite:///$parapente_db_host_dir/dashboard.db
DATABASE_URL=sqlite:///$parapente_db_host_dir/dashboard.db
BACKEND_LOG_FILE=$data_root/logs/dashboard.log
BACKEND_PARAGLIDING_DATA_ROOT=$parapente_media_host_dir
BACKEND_USE_FAKE_REDIS=true
BACKEND_JOB_QUEUE_BACKEND=thread
BACKEND_SCHEDULER_ENABLED=false
KARTING_DATABASE_URL=sqlite:///$karting_source_db
KARTING_MEDIA_HOST_DIR=$data_root/karting/media
KARTING_MEDIA_ROOT=$data_root/karting/media
KARTING_IMPORT_ROOT=$data_root/karting/data/imports
KARTING_OUTPUT_ROOT=$data_root/karting/videos
KARTING_REDIS_URL=redis://localhost:6379/1
KARTING_FRONTEND_ORIGIN=http://localhost:15174
YOUTUBE_REDIRECT_URI=http://localhost:15174/api/youtube/callback
ENV
  chmod 600 "$env_file"
  echo "Created a private local .env with fresh dashboard credentials."
fi

if ! grep -Eq '^[[:space:]]*(export[[:space:]]+)?KARTING_MEDIA_HOST_DIR[[:space:]]*=' "$env_file"; then
  printf '\nKARTING_MEDIA_HOST_DIR=${ACTIVITES_DATA_ROOT:-/home/capic/docker-data/dashboard-activites}/karting/media\n' >> "$env_file"
  echo "Migrated the existing Karting media mount into KARTING_MEDIA_HOST_DIR."
fi

update_env_value() {
  local key="$1" value="$2" encoded_value temporary
  value="${value//\\/\\\\}"
  value="${value//\"/\\\"}"
  value="${value//\$/\$\$}"
  encoded_value="\"$value\""
  temporary="$(mktemp "$env_file.tmp.XXXXXX")"
  VALUE="$encoded_value" awk -v key="$key" '
    function has_unescaped_quote(value, quote, first, i, escaped, char) {
      if (quote != "\047" && quote != "\042") return 1
      escaped = 0
      for (i = first; i <= length(value); i++) {
        char = substr(value, i, 1)
        if (escaped) { escaped = 0; continue }
        if (char == "\\") { escaped = 1; continue }
        if (char == quote) return 1
      }
      return 0
    }
    function starts_with_quote(value) {
      return substr(value, 1, 1) == "\047" || substr(value, 1, 1) == "\042"
    }
    BEGIN { found = 0; skip_assignment = 0; skip_quote = "" }
    skip_assignment {
      if (has_unescaped_quote($0, skip_quote, 1)) skip_assignment = 0
      next
    }
    index($0, key "=") == 1 {
      original_value = substr($0, length(key) + 2)
      skip_quote = substr(original_value, 1, 1)
      if (starts_with_quote(original_value) && !has_unescaped_quote(original_value, skip_quote, 2)) {
        skip_assignment = 1
      }
      if (!found) print key "=" ENVIRON["VALUE"]
      found = 1
      next
    }
    { print }
    END { if (!found) print key "=" ENVIRON["VALUE"] }
  ' "$env_file" > "$temporary"
  mv "$temporary" "$env_file"
}

update_env_value ACTIVITES_ADMIN_EMAIL "$admin_email"
update_env_value ACTIVITES_ADMIN_PASSWORD "$admin_password"
update_env_value BACKEND_ADMIN_EMAIL ""
update_env_value BACKEND_ADMIN_PASSWORD ""
update_env_value PARAPENTE_ADMIN_EMAIL ""
update_env_value PARAPENTE_ADMIN_PASSWORD ""
update_env_value PARAPENTE_DB_HOST_DIR "$parapente_db_host_dir"
update_env_value PARAPENTE_MEDIA_HOST_DIR "$parapente_media_host_dir"
update_env_value KARTING_DATABASE_DIR "$karting_database_dir"
update_env_value BACKEND_DATABASE_URL "sqlite:///$parapente_db_host_dir/dashboard.db"
update_env_value DATABASE_URL "sqlite:///$parapente_db_host_dir/dashboard.db"
update_env_value BACKEND_PARAGLIDING_DATA_ROOT "$parapente_media_host_dir"
update_env_value KARTING_DATABASE_URL "sqlite:///$karting_source_db"

mkdir -p \
  "$data_root/karting/data" "$data_root/karting/media" \
  "$data_root/karting/videos" "$data_root/redis" "$data_root/logs"
echo "Local data root: $data_root"
echo "Start the local stack with: docker compose up -d --build"
