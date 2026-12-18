#!/usr/bin/env bash
set -e
APP_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$APP_DIR"
export HOST="${HOST:-0.0.0.0}"
export PORT="${PORT:-3000}"

# Stop any stale ClipForge Studio server on the same port to prevent EADDRINUSE
pkill -f "node server.js" 2>/dev/null || true
sleep 0.4

VER=$(node -p "require('./package.json').version" 2>/dev/null || echo "21.0.0")
echo "Starting ClipForge Studio v${VER} on http://localhost:${PORT} ..."
if command -v termux-open-url >/dev/null 2>&1; then
  (sleep 2 && termux-open-url "http://localhost:${PORT}") &
fi
exec node server.js
