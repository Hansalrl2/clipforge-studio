#!/usr/bin/env bash
# ============================================================================
#  ClipForge Studio v15.0.0 — Interactive Terminal Check-Update & Auto-Updater
#  Tanpa buka browser/Google! Cek versi GitHub -> ketik y / ya -> langsung update.
#  Aman: config/api-keys.env, config/cookies.txt & local-data/ tetap terjaga.
# ============================================================================
set -e
APP_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$APP_DIR"

REPO="Hansalrl2/clipforge-studio"
RAW_PKG="https://raw.githubusercontent.com/${REPO}/main/package.json"
TAR_URL="https://github.com/${REPO}/archive/refs/heads/main.tar.gz"

LOCAL_VER=$(node -p "require('./package.json').version" 2>/dev/null || echo "0.0.0")
echo ""
echo "=================================================="
echo "  ClipForge Studio — Check Update (Terminal)"
echo "=================================================="
echo "  Versi Terpasang : v${LOCAL_VER}"
echo -n "  Mengecek GitHub : "

REMOTE_VER=$(curl -fsSL --max-time 10 "$RAW_PKG" 2>/dev/null | node -e "const d=require('fs').readFileSync(0,'utf8');try{console.log(JSON.parse(d).version||'unknown')}catch{console.log('unknown')}" 2>/dev/null || echo "offline")

if [ "$REMOTE_VER" = "offline" ] || [ "$REMOTE_VER" = "unknown" ]; then
  echo "Gagal terhubung ke GitHub (cek koneksi internet)."
  exit 1
fi

echo "v${REMOTE_VER}"
echo "--------------------------------------------------"

if [ "$LOCAL_VER" = "$REMOTE_VER" ]; then
  echo "  [OK] Tools sudah di versi terbaru (v${LOCAL_VER})."
  read -r -p "  Tetap paksa sinkronisasi ulang dari GitHub? [y/n]: " ANS
else
  echo "  [NEW] Update baru tersedia: v${LOCAL_VER} -> v${REMOTE_VER}!"
  read -r -p "  Update sekarang langsung dari terminal? [y/ya / n]: " ANS
fi

ANS_LOWER=$(echo "$ANS" | tr '[:upper:]' '[:lower:]' | xargs)
if [ "$ANS_LOWER" != "y" ] && [ "$ANS_LOWER" != "ya" ] && [ "$ANS_LOWER" != "yes" ]; then
  echo "  [BATAL] Update dibatalkan."
  exit 0
fi

echo ""
echo "[1/4] Mem-backup config/ & local-data/..."
TMP_BAK="/tmp/clipforge_bak_$$"
mkdir -p "$TMP_BAK"
[ -d config ] && cp -r config "$TMP_BAK/config"
[ -d local-data ] && cp -r local-data "$TMP_BAK/local-data"

echo "[2/4] Mengunduh pembaruan terbaru dari GitHub (${REPO})..."
if [ -d .git ] && command -v git >/dev/null 2>&1; then
  git fetch origin main --depth=1
  git reset --hard origin/main
else
  TMP_DL="/tmp/clipforge_dl_$$"
  mkdir -p "$TMP_DL"
  curl -fsSL "$TAR_URL" -o "$TMP_DL/main.tar.gz"
  tar -xzf "$TMP_DL/main.tar.gz" -C "$TMP_DL"
  cp -rf "$TMP_DL"/clipforge-studio-main/* "$APP_DIR/"
  cp -rf "$TMP_DL"/clipforge-studio-main/.github "$APP_DIR/" 2>/dev/null || true
  rm -rf "$TMP_DL"
fi

echo "[3/4] Mengembalikan config/api-keys.env, cookies.txt & local-data/..."
[ -f "$TMP_BAK/config/api-keys.env" ] && cp -f "$TMP_BAK/config/api-keys.env" config/api-keys.env
[ -f "$TMP_BAK/config/cookies.txt" ] && cp -f "$TMP_BAK/config/cookies.txt" config/cookies.txt
[ -f "$TMP_BAK/config/links.txt" ] && cp -f "$TMP_BAK/config/links.txt" config/links.txt
[ -d "$TMP_BAK/local-data" ] && cp -rf "$TMP_BAK/local-data" .
rm -rf "$TMP_BAK"
chmod +x *.sh 2>/dev/null || true

echo "[4/4] Memasang modul NPM & memverifikasi integritas..."
npm install --omit=dev --no-audit --no-fund
npm run check

NEW_VER=$(node -p "require('./package.json').version" 2>/dev/null || echo "$REMOTE_VER")
echo ""
echo "[DONE] Berhasil di-update ke ClipForge Studio v${NEW_VER}!"
echo "       Jalankan ./start.sh atau ./start-24h.sh"
