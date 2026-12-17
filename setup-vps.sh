#!/usr/bin/env bash
set -e
echo "=== ClipForge Studio v6.0.0 — Linux VPS / Server Installer ==="
sudo apt-get update -y
sudo apt-get install -y curl git ffmpeg python3 python3-pip
if ! command -v node >/dev/null 2>&1; then
  curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
  sudo apt-get install -y nodejs
fi
pip3 install -U yt-dlp --break-system-packages 2>/dev/null || pip3 install -U yt-dlp
npm install --omit=dev
if ! command -v pm2 >/dev/null 2>&1; then
  sudo npm install -g pm2
fi
pm2 delete clipforge-studio 2>/dev/null || true
HOST=0.0.0.0 PORT=3000 pm2 start server.js --name clipforge-studio
pm2 save
echo ""
echo "[VPS READY] ClipForge Studio berjalan 24/7 via PM2!"
echo "Akses di browser: http://$(curl -s ifconfig.me || echo 'IP-VPS-KAMU'):3000"
