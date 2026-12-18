#!/usr/bin/env bash
# ============================================================================
#  CLIPFORGE STUDIO v21.0.0 — Auto Split (<1.8GB) & Upload 5GB AI Pack
#  to GitHub Releases (Hansalrl2/clipforge-studio)
#  Author  : Hansalrl2
#  License : AGPL-3.0-only | Copyright (C) 2026 Hansalrl2
# ============================================================================
set -euo pipefail

REPO="Hansalrl2/clipforge-studio"
TAG="${1:-v21.0.0-ai-5gb}"
MODELS_DIR="${HOME}/.clipforge-studio-data/offline-ai-models-5gb"
STAGE_DIR="${HOME}/.clipforge-studio-data/release-stage-1800m"

echo "=== ClipForge Studio v21.0.0 — GitHub Releases 5GB Auto-Uploader ==="
echo "Target Repo : ${REPO}"
echo "Release Tag : ${TAG}"
echo "Models Dir  : ${MODELS_DIR}"

if ! command -v gh >/dev/null 2>&1; then
  echo "[INFO] Menginstall GitHub CLI (gh)..."
  if command -v pkg >/dev/null 2>&1; then
    pkg install -y gh
  else
    echo "[ERROR] Install GitHub CLI (gh) terlebih dahulu: https://cli.github.com/"
    exit 1
  fi
fi

if ! gh auth status >/dev/null 2>&1; then
  echo "[INFO] Silakan login GitHub CLI sekali saja..."
  gh auth login
fi

mkdir -p "${MODELS_DIR}" "${STAGE_DIR}"
rm -rf "${STAGE_DIR:?}/"*

if [ -z "$(ls -A "${MODELS_DIR}" 2>/dev/null || true)" ]; then
  echo "[INFO] Folder ${MODELS_DIR} masih kosong."
  echo "Taruh file model AI (GGUF/ONNX/BIN) ke folder tersebut atau jalankan unduhan dari Tab Studio -> Suite 5GB, lalu jalankan ulang ./upload-5gb-release.sh"
  exit 0
fi

echo "[1/3] Memeriksa ukuran file & auto-split file > 1.8 GB (batas GitHub Releases: 2 GB/file)..."
for f in "${MODELS_DIR}"/*; do
  [ -f "$f" ] || continue
  base="$(basename "$f")"
  size_bytes="$(wc -c < "$f")"
  # 1.8 GB = 1887436800 bytes
  if [ "${size_bytes}" -gt 1887436800 ]; then
    echo "  -> Memecah ${base} menjadi bagian 1.8 GB..."
    split -b 1800M -d -a 3 "$f" "${STAGE_DIR}/${base}.part"
  else
    echo "  -> Siap upload langsung: ${base}"
    cp "$f" "${STAGE_DIR}/${base}"
  fi
done

echo "[2/3] Membuat / memperbarui GitHub Release ${TAG}..."
if ! gh release view "${TAG}" --repo "${REPO}" >/dev/null 2>&1; then
  gh release create "${TAG}" \
    --repo "${REPO}" \
    --title "ClipForge Studio 5GB Offline AI Clipper Pack (${TAG})" \
    --notes "Paket model AI Offline (~5 GB) untuk ClipForge Studio. File >1.8 GB otomatis dipecah (.part000, .part001, dst.) agar lolos batas 2 GB/file GitHub Releases. Gabungkan kembali dengan: cat namafile.part* > namafile"
fi

echo "[3/3] Mengunggah semua aset ke GitHub Releases..."
gh release upload "${TAG}" "${STAGE_DIR}"/* --repo "${REPO}" --clobber

rm -rf "${STAGE_DIR}"
echo "=== SELESAI! Semua aset 5GB berhasil diunggah ke https://github.com/${REPO}/releases/tag/${TAG} ==="
