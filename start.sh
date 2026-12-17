#!/usr/bin/env bash
set -e
export HOST="${HOST:-0.0.0.0}"
export PORT="${PORT:-3000}"
echo "Starting ClipForge Studio v6.0.0 on http://localhost:$PORT ..."
if command -v termux-open-url >/dev/null 2>&1; then
  (sleep 2 && termux-open-url "http://localhost:$PORT") &
fi
exec node server.js
