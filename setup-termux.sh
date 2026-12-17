#!/data/data/com.termux/files/usr/bin/bash
set -e
echo "=== ClipForge Studio v6.1.0 — Android Phone & Tablet Termux Installer ==="
echo "Mendukung semua HP & Tablet Android (termasuk RAM kecil) + plugin galeri otomatis"
echo "[1/4] Meminta izin akses penyimpanan & Galeri Android..."
termux-setup-storage || true
echo "[2/4] Update paket & instal semua plugin (Node.js, FFmpeg, Python, Aria2, Termux-API)..."
pkg update -y && pkg upgrade -y
pkg install -y nodejs ffmpeg python git aria2 termux-api
echo "[3/4] Instal yt-dlp terbaru..."
pip install -U yt-dlp
echo "[4/4] Instal dependensi ClipForge Studio..."
npm install --omit=dev
chmod +x start.sh update.sh push-github.sh push-wiki.sh achieve-helper.sh
echo ""
echo "[DONE] Semua plugin siap! Jalankan: ./start.sh"
echo "[APP]  Buka di Chrome: http://localhost:3000"
