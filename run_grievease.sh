#!/usr/bin/env bash

set -Eeuo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BACKEND_DIR="$ROOT_DIR/backend"
FRONTEND_DIR="$ROOT_DIR/frontend"
BACKEND_ENV="$BACKEND_DIR/.env"
BACKEND_PID=""
FRONTEND_PID=""

cleanup() {
  trap - EXIT INT TERM
  if [[ -n "$FRONTEND_PID" ]] && kill -0 "$FRONTEND_PID" 2>/dev/null; then
    kill "$FRONTEND_PID" 2>/dev/null || true
  fi
  if [[ -n "$BACKEND_PID" ]] && kill -0 "$BACKEND_PID" 2>/dev/null; then
    kill "$BACKEND_PID" 2>/dev/null || true
  fi
  [[ -z "$FRONTEND_PID" ]] || wait "$FRONTEND_PID" 2>/dev/null || true
  [[ -z "$BACKEND_PID" ]] || wait "$BACKEND_PID" 2>/dev/null || true
}

trap cleanup EXIT INT TERM

if ! command -v python3 >/dev/null 2>&1; then
  echo "Error: Python 3 is required." >&2
  exit 1
fi
if [[ ! -f "$BACKEND_ENV" ]]; then
  cp "$BACKEND_DIR/.env.example" "$BACKEND_ENV"
fi

# A per-install signing key is generated locally when the environment file is
# new or still has the blank example value. Existing configured keys are kept.
python3 - "$BACKEND_ENV" <<'PY'
from pathlib import Path
import secrets
import sys

env_path = Path(sys.argv[1])
lines = env_path.read_text().splitlines()
secret_index = next((i for i, line in enumerate(lines) if line.startswith("SECRET_KEY=")), None)
if secret_index is None:
    lines.append(f"SECRET_KEY={secrets.token_urlsafe(48)}")
elif not lines[secret_index].partition("=")[2].strip():
    lines[secret_index] = f"SECRET_KEY={secrets.token_urlsafe(48)}"
env_path.write_text("\n".join(lines) + "\n")
PY

if [[ ! -x "$BACKEND_DIR/.venv/bin/uvicorn" || ! -x "$BACKEND_DIR/.venv/bin/alembic" ]]; then
  echo "Preparing backend Python environment..."
  python3 -m venv "$BACKEND_DIR/.venv"
  "$BACKEND_DIR/.venv/bin/python" -m pip install -r "$BACKEND_DIR/requirements.txt"
fi

echo "Applying database migrations..."
(cd "$BACKEND_DIR" && .venv/bin/alembic upgrade head)
echo "Preparing demo data (existing records are preserved)..."
(cd "$BACKEND_DIR" && .venv/bin/python seed.py)

echo "Starting GrievEase API at http://127.0.0.1:8000..."
(cd "$BACKEND_DIR" && exec .venv/bin/uvicorn main:app --host 127.0.0.1 --port 8000 --reload) &
BACKEND_PID=$!

echo "Waiting for the API..."
for attempt in {1..30}; do
  if ! kill -0 "$BACKEND_PID" 2>/dev/null; then
    echo "Error: Backend stopped during startup." >&2
    exit 1
  fi
  if python3 -c 'from urllib.request import urlopen; urlopen("http://127.0.0.1:8000/health", timeout=1).read()' >/dev/null 2>&1; then
    break
  fi
  if [[ "$attempt" == 30 ]]; then
    echo "Error: Backend did not become ready within 30 seconds." >&2
    exit 1
  fi
  sleep 1
done

if ! command -v node >/dev/null 2>&1 || ! command -v npm >/dev/null 2>&1; then
  echo "The API is running at http://127.0.0.1:8000, but Node.js and npm are required for the frontend." >&2
  echo "Install Node.js, then rerun this script. Press Ctrl+C to stop the API." >&2
  wait "$BACKEND_PID"
  exit $?
fi

if [[ ! -x "$FRONTEND_DIR/node_modules/.bin/vite" ]]; then
  echo "Installing frontend dependencies..."
  if ! (cd "$FRONTEND_DIR" && npm install); then
    echo "Frontend dependency installation failed. The API is still running at http://127.0.0.1:8000." >&2
    echo "Restore npm registry access and rerun this script. Press Ctrl+C to stop the API." >&2
    wait "$BACKEND_PID"
    exit $?
  fi
fi

echo "Starting GrievEase frontend at http://127.0.0.1:5173..."
(cd "$FRONTEND_DIR" && npm run dev -- --host 127.0.0.1 --strictPort) &
FRONTEND_PID=$!

echo "GrievEase is running. Press Ctrl+C to stop both servers."
wait "$BACKEND_PID" "$FRONTEND_PID"
