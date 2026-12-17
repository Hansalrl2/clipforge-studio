#!/usr/bin/env bash
echo "=== Menghentikan ClipForge Studio 24/7 ==="
if command -v pm2 >/dev/null 2>&1; then
  pm2 delete clipforge-studio 2>/dev/null || true
fi
if [ -f logs/clipforge.pid ]; then
  PID="$(cat logs/clipforge.pid)"
  pkill -P "$PID" 2>/dev/null || true
  kill "$PID" 2>/dev/null || true
  rm -f logs/clipforge.pid
fi
pkill -f "node server.js" 2>/dev/null || true
if command -v termux-wake-unlock >/dev/null 2>&1; then
  termux-wake-unlock || true
fi
echo "[STOPPED] ClipForge Studio 24/7 sudah dihentikan dengan aman."
