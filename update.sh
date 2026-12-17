#!/usr/bin/env bash
set -e
REPO_URL="https://github.com/Hansalrl2/clipforge-studio.git"
echo "=== ClipForge Studio — Auto-Update Langsung (Tanpa Clone Manual) ==="

WAS_RUNNING=0
if [ -f logs/clipforge.pid ] && kill -0 "$(cat logs/clipforge.pid)" 2>/dev/null; then
  WAS_RUNNING=1
  bash stop-24h.sh || true
elif command -v pm2 >/dev/null 2>&1 && pm2 list | grep -q "clipforge-studio"; then
  WAS_RUNNING=1
fi

if [ ! -d ".git" ]; then
  echo "[1/4] Inisialisasi sinkronisasi Git otomatis (folder config/ & local-data/ tetap aman)..."
  git init
  git branch -M main
  git remote add origin "$REPO_URL"
fi

echo "[2/4] Mengambil pembaruan terbaru dari GitHub ($REPO_URL)..."
git fetch origin main
git reset --hard origin/main

echo "[3/4] Memperbarui paket Node.js & memastikan skrip siap jalan..."
npm install --omit=dev --no-audit --no-fund
chmod +x *.sh 2>/dev/null || true

echo "[4/4] Verifikasi integritas GNU AGPLv3 & SHA-256..."
npm run verify

if [ "$WAS_RUNNING" -eq 1 ]; then
  echo "[AUTO-RESTART] Menyalakan kembali mode 24/7..."
  bash start-24h.sh
else
  echo "[DONE] Update selesai! Jalankan ./start.sh atau mode 24 jam: bash start-24h.sh"
fi
