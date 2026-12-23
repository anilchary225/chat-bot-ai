#!/usr/bin/env bash
set -euo pipefail

release_id="${1:?release id is required}"
archive_path="${2:?release archive path is required}"
if [[ ! "$release_id" =~ ^[a-f0-9]{40}-[0-9]+$ ]]; then
  echo "Invalid release id" >&2
  exit 2
fi

service="zenoxi-api.service"
base_dir="/home/ubuntu/.local/share/zenoxi"
release_dir="$base_dir/releases/$release_id"
new_backend="$release_dir/backend"
old_backend="$(systemctl show --property=WorkingDirectory --value "$service")"

if [[ -z "$old_backend" || ! -d "$old_backend" ]]; then
  echo "Could not resolve the currently running backend directory" >&2
  exit 1
fi
if [[ ! -f "$archive_path" ]]; then
  echo "Release archive not found: $archive_path" >&2
  exit 1
fi

mkdir -p "$release_dir"
tar -xzf "$archive_path" -C "$release_dir"
if [[ ! -f "$new_backend/requirements.txt" || ! -f "$new_backend/app/main.py" ]]; then
  echo "Archive did not contain the expected FastAPI backend" >&2
  exit 1
fi

if [[ ! -f "$new_backend/.env" ]]; then
  if [[ ! -f "$old_backend/.env" ]]; then
    echo "Production .env was not found in the current release" >&2
    exit 1
  fi
  ln -s "$old_backend/.env" "$new_backend/.env"
fi

python3 -m venv "$new_backend/.venv"
"$new_backend/.venv/bin/python" -m pip install --disable-pip-version-check -r "$new_backend/requirements.txt"
"$new_backend/.venv/bin/python" -m compileall -q "$new_backend/app"
(
  cd "$new_backend"
  .venv/bin/python - <<'PY'
from app.main import app

paths = set(app.openapi().get("paths", {}))
required = {
    "/api/resume/tailor-stream",
    "/api/chats/{chat_id}",
    "/api/user/profile",
}
missing = required - paths
if missing:
    raise SystemExit("Missing required API paths: " + ", ".join(sorted(missing)))
print("Release import and route preflight passed")
PY
)

write_service_override() {
  local backend_dir="$1"
  sudo tee "/etc/systemd/system/$service.d/release.conf" >/dev/null <<EOF
[Service]
WorkingDirectory=$backend_dir
ExecStart=
ExecStart=$backend_dir/.venv/bin/python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --no-proxy-headers --no-access-log --log-level info
EOF
}

check_health() {
  local response_file
  response_file="$(mktemp)"
  for _ in $(seq 1 30); do
    if curl -fsS --max-time 3 "http://127.0.0.1:8000/api/health" -o "$response_file" 2>/dev/null; then
      if python3 - "$response_file" <<'PY'
import json, sys
from urllib.request import urlopen

with open(sys.argv[1], encoding="utf-8") as file:
    health = json.load(file)
if health.get("status") != "ok" or health.get("database") != "connected":
    raise SystemExit(1)
with urlopen("http://127.0.0.1:8000/openapi.json", timeout=5) as response:
    paths = set(json.load(response).get("paths", {}))
required = {"/api/resume/tailor-stream", "/api/chats/{chat_id}", "/api/user/profile"}
missing = required - paths
if missing:
    raise SystemExit("Live route check failed: " + ", ".join(sorted(missing)))
PY
      then
        rm -f "$response_file"
        return 0
      fi
    fi
    sleep 1
  done
  cat "$response_file" >&2 || true
  rm -f "$response_file"
  return 1
}

sudo install -d -m 755 "/etc/systemd/system/$service.d"
write_service_override "$new_backend"
sudo systemctl daemon-reload
sudo systemctl restart "$service"

if ! check_health; then
  echo "New backend failed its health check; restoring the previous release" >&2
  write_service_override "$old_backend"
  sudo systemctl daemon-reload
  sudo systemctl restart "$service"
  check_health || echo "Warning: the previous release health check also failed" >&2
  exit 1
fi

systemctl is-active --quiet "$service"
rm -f "$archive_path" "/tmp/zenoxi-deploy-$release_id.sh"
echo "Deployed $release_id successfully"
