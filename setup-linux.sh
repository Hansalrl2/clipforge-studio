#!/usr/bin/env bash
set -e
echo "=== ClipForge Studio v12.0.0 — Universal Linux Installer (Kali / Ubuntu / Debian / Arch / Fedora / WSL2 / Chromebook) ==="

SUDO=""
if [ "$(id -u)" -ne 0 ] && command -v sudo >/dev/null 2>&1; then
  SUDO="sudo"
fi

if command -v apt-get >/dev/null 2>&1; then
  echo "[1/3] Detected APT distro (Kali Linux / Debian / Ubuntu / Parrot / Chromebook)..."
  $SUDO apt-get update -y
  $SUDO apt-get install -y curl git ffmpeg aria2 python3 python3-pip
  if ! command -v node >/dev/null 2>&1; then
    curl -fsSL https://deb.nodesource.com/setup_20.x | $SUDO -E bash -
    $SUDO apt-get install -y nodejs
  fi
elif command -v pacman >/dev/null 2>&1; then
  echo "[1/3] Detected Arch Linux / Manjaro..."
  $SUDO pacman -Sy --noconfirm nodejs npm ffmpeg aria2 python python-pip git curl yt-dlp
elif command -v dnf >/dev/null 2>&1; then
  echo "[1/3] Detected Fedora / RHEL / Rocky..."
  $SUDO dnf install -y nodejs npm ffmpeg aria2 python3 python3-pip git curl
elif command -v zypper >/dev/null 2>&1; then
  echo "[1/3] Detected openSUSE..."
  $SUDO zypper --non-interactive install nodejs20 npm20 ffmpeg aria2 python3 python3-pip git curl
elif command -v apk >/dev/null 2>&1; then
  echo "[1/3] Detected Alpine Linux..."
  $SUDO apk add --no-cache nodejs npm ffmpeg aria2 python3 py3-pip git curl
else
  echo "[WARN] Package manager tidak dikenal; pastikan node, npm, ffmpeg, dan yt-dlp sudah terpasang."
fi

echo "[2/3] Installing / updating yt-dlp..."
if ! command -v yt-dlp >/dev/null 2>&1; then
  pip3 install -U yt-dlp --break-system-packages 2>/dev/null || pip3 install -U yt-dlp 2>/dev/null || ($SUDO apt-get install -y yt-dlp 2>/dev/null || true)
else
  pip3 install -U yt-dlp --break-system-packages 2>/dev/null || true
fi

echo "[3/3] Installing ClipForge Studio Node dependencies..."
npm install --omit=dev
chmod +x start.sh update.sh setup-universal.sh push-github.sh push-wiki.sh achieve-helper.sh 2>/dev/null || true
echo ""
echo "[DONE] ClipForge Studio v12.0.0 siap dipakai di $(grep '^PRETTY_NAME=' /etc/os-release 2>/dev/null | cut -d= -f2 | tr -d '"' || echo 'Linux')!"
echo "Jalankan studio: ./start.sh  ->  buka http://localhost:3000"
