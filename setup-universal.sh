#!/usr/bin/env bash
set -e
echo "=== ClipForge Studio v12.0.0 — 1-Click Universal Auto-Detect Installer ==="
if [ -n "$TERMUX_VERSION" ] || [ -d "/data/data/com.termux" ]; then
  echo "[AUTO] Terdeteksi Android Termux (HP / Tablet)"
  exec bash setup-termux.sh
elif [ "$(uname -s)" = "Darwin" ]; then
  echo "[AUTO] Terdeteksi macOS"
  exec bash setup-macos.sh
else
  echo "[AUTO] Terdeteksi Linux (Kali / Ubuntu / Debian / Arch / Fedora / VPS / WSL2)"
  exec bash setup-linux.sh
fi
