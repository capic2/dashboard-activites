#!/usr/bin/env bash
set -euo pipefail

repo_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
env_file="$repo_root/.env"
data_root="$repo_root/.local/dashboard-activites"

if [[ ! -f "$env_file" ]]; then
  admin_email="admin@localhost"
  copied_db="$data_root/parapente/db/dashboard.db"
  if [[ -f "$copied_db" ]]; then
    admin_email="$(python3 - "$copied_db" <<'PY'
import sqlite3
import sys

with sqlite3.connect(f"file:{sys.argv[1]}?mode=ro", uri=True) as db:
    row = db.execute("SELECT email FROM users WHERE is_active = 1 ORDER BY email LIMIT 1").fetchone()
print(row[0] if row else "admin@localhost")
PY
)"
  fi
  cat > "$env_file" <<ENV
ENVIRONMENT=development
ACTIVITES_DATA_ROOT=$data_root
ACTIVITES_BIND_IP=127.0.0.1
ACTIVITES_API_PORT=18000
ACTIVITES_PARAPENTE_PORT=15173
ACTIVITES_KARTING_PORT=15174
ACTIVITES_ADMIN_EMAIL=$admin_email
ACTIVITES_ADMIN_PASSWORD=$(openssl rand -base64 30)
ACTIVITES_JWT_SECRET=$(openssl rand -hex 48)
BACKEND_ADMIN_EMAIL=$admin_email
BACKEND_ADMIN_PASSWORD=\${ACTIVITES_ADMIN_PASSWORD}
BACKEND_JWT_SECRET=\${ACTIVITES_JWT_SECRET}
BACKEND_METRICS_TOKEN=$(openssl rand -hex 32)
BACKEND_WEATHERAPI_KEY=local-development-placeholder
BACKEND_DATABASE_URL=sqlite:///$data_root/parapente/db/dashboard.db
DATABASE_URL=sqlite:///$data_root/parapente/db/dashboard.db
BACKEND_LOG_FILE=$data_root/logs/dashboard.log
BACKEND_PARAGLIDING_DATA_ROOT=$data_root/parapente/media
BACKEND_USE_FAKE_REDIS=true
BACKEND_JOB_QUEUE_BACKEND=thread
BACKEND_SCHEDULER_ENABLED=false
KARTING_DATABASE_URL=sqlite:///$data_root/karting/data/karting.db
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

mkdir -p \
  "$data_root/parapente/db" "$data_root/parapente/media" \
  "$data_root/karting/data" "$data_root/karting/media" \
  "$data_root/karting/videos" "$data_root/redis" "$data_root/logs"
echo "Local data root: $data_root"
echo "Start the isolated stack with: docker compose up -d --build"
