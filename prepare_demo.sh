#!/usr/bin/env bash
# Master demo preparation wrapper for Linux / macOS.
# Delegates to prepare_demo.py to build/start the full Docker stack,
# wait for health checks, seed all demo accounts/data, and verify E2E health.
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

if command -v python3 >/dev/null 2>&1; then
  exec python3 "${SCRIPT_DIR}/prepare_demo.py" "$@"
elif command -v python >/dev/null 2>&1; then
  exec python "${SCRIPT_DIR}/prepare_demo.py" "$@"
else
  echo "[ERROR] Python 3.11+ is required in PATH to run prepare_demo.py." >&2
  exit 1
fi
