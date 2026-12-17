#!/usr/bin/env bash
set -e
echo "=== ClipForge Studio v6.1.0 — macOS Installer (Apple Silicon & Intel) ==="
if ! command -v brew >/dev/null 2>&1; then
  echo "Installing Homebrew..."
  /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
fi
brew install node ffmpeg yt-dlp aria2
npm install --omit=dev
chmod +x start.sh update.sh
echo "[DONE] Jalankan studio dengan: ./start.sh -> buka http://localhost:3000"
