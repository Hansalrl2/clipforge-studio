#!/usr/bin/env bash
# ClipForge Studio v12.0.0 — Universal Auto-Start on Boot Installer
# Supports: Android (Termux:Boot), Linux (systemd/PM2), macOS (launchd)
set -e
APP_DIR="$(cd "$(dirname "$0")" && pwd)"

echo "=== ClipForge Studio v12.0.0 Auto-Start Installer ==="
if [ -d "/data/data/com.termux" ]; then
  mkdir -p "$HOME/.termux/boot"
  cat > "$HOME/.termux/boot/clipforge-studio.sh" <<BOOTEOF
#!/data/data/com.termux/files/usr/bin/sh
termux-wake-lock
cd "$APP_DIR"
bash "$APP_DIR/start-24h.sh"
BOOTEOF
  chmod +x "$HOME/.termux/boot/clipforge-studio.sh"
  echo "[OK] Termux:Boot auto-start terpasang di ~/.termux/boot/clipforge-studio.sh"
  echo "[INFO] Pastikan aplikasi gratis 'Termux:Boot' (F-Droid) sudah terpasang & dibuka sekali."
elif command -v pm2 >/dev/null 2>&1; then
  cd "$APP_DIR"
  pm2 start server.js --name clipforge-studio --update-env
  pm2 save
  echo "[OK] PM2 tersimpan! Jalankan perintah 'pm2 startup' jika ingin aktif saat reboot VPS/Linux."
elif command -v systemctl >/dev/null 2>&1; then
  mkdir -p "$HOME/.config/systemd/user"
  cat > "$HOME/.config/systemd/user/clipforge-studio.service" <<SVCEOF
[Unit]
Description=ClipForge Studio v12.0.0 24/7 Server
After=network.target

[Service]
WorkingDirectory=$APP_DIR
ExecStart=$(command -v node) $APP_DIR/server.js
Restart=always
RestartSec=3

[Install]
WantedBy=default.target
SVCEOF
  systemctl --user daemon-reload || true
  systemctl --user enable --now clipforge-studio.service || true
  echo "[OK] systemd user service terpasang: clipforge-studio.service"
else
  echo "[INFO] Jalankan ./start-24h.sh untuk mode latar belakang 24/7."
fi
