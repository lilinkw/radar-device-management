#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
py=.venv/bin/python
if [ ! -x "$py" ]; then
  echo "Hãy cài đặt môi trường theo README.md." >&2
  exit 1
fi
if ! "$py" apps/backend/manage.py migrate --check; then
  "$py" scripts/backup.py
  "$py" apps/backend/manage.py migrate
fi
exec "$py" apps/backend/manage.py runserver "127.0.0.1:${RADAR_PORT:-8000}" --noreload --insecure
