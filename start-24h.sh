#!/usr/bin/env bash
set -e
export HOST="${HOST:-0.0.0.0}"
export PORT="${PORT:-3000}"
mkdir -p logs

echo "=== ClipForge Studio v21.0.0 — 24/7 Background Runner ==="

# Android Termux Wake-Lock agar tetap jalan 24 jam walau layar HP dimatikan
if command -v termux-wake-lock >/dev/null 2>&1; then
  termux-wake-lock || true
  echo "[ANDROID] Termux Wake-Lock aktif (tidak mati saat layar HP dimatikan)."
fi

# Gunakan PM2 otomatis jika tersedia (VPS / PC / Kali Linux)
if command -v pm2 >/dev/null 2>&1; then
  pm2 delete clipforge-studio 2>/dev/null || true
  HOST="$HOST" PORT="$PORT" pm2 start server.js --name clipforge-studio
  pm2 save 2>/dev/null || true
  echo "[24/7 PM2] ClipForge Studio berjalan 24 jam di http://localhost:$PORT"
  echo "Hentikan kapan saja dengan: bash stop-24h.sh"
  exit 0
fi

# Built-in Auto-Restart Watchdog Background Loop (Termux / Linux / macOS)
if [ -f logs/clipforge.pid ] && kill -0 "$(cat logs/clipforge.pid)" 2>/dev/null; then
  echo "[INFO] ClipForge Studio 24/7 sudah berjalan (PID $(cat logs/clipforge.pid))."
  echo "Buka di browser: http://localhost:$PORT"
  exit 0
fi

nohup bash -c '
  while true; do
    node server.js >> logs/clipforge-24h.log 2>&1
    echo "[$(date)] Server berhenti, auto-restart dalam 3 detik..." >> logs/clipforge-24h.log
    sleep 3
  done
' >/dev/null 2>&1 &

echo $! > logs/clipforge.pid
sleep 1
echo "[24/7 READY] ClipForge Studio berjalan di latar belakang 24 jam (PID $(cat logs/clipforge.pid))!"
echo ">>> Buka di Chrome / Browser: http://localhost:$PORT"
echo ">>> Cek log live : tail -f logs/clipforge-24h.log"
echo ">>> Stop 24 jam  : bash stop-24h.sh"
