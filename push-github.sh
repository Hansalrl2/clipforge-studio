#!/usr/bin/env bash
set -e
REPO_URL="https://github.com/Hansalrl2/clipforge-studio.git"
echo "=== Push ClipForge Studio (AGPL-3.0) ke GitHub ==="
if [ ! -d ".git" ]; then
  git init
  git branch -M main
fi
git remote remove origin 2>/dev/null || true
git remote add origin "$REPO_URL"
git add .
git commit -m "Release ClipForge Studio v6.2.0 (GNU AGPLv3 Locked)" || true
git pull origin main --allow-unrelated-histories --no-edit -X ours 2>/dev/null || true
git push -u origin main
echo "[DONE] Berhasil push ke $REPO_URL!"
