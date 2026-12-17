#!/usr/bin/env bash
set -e
REPO_URL="https://github.com/Hansalrl2/clipforge-studio.git"
echo "=== Push ClipForge Studio v8.1.0 (GNU AGPLv3) ke GitHub ==="
if [ ! -d ".git" ]; then
  git init
  git branch -M main
fi
git remote remove origin 2>/dev/null || true
git remote add origin "$REPO_URL"
git add -A
git add -f assets/ docs/ public/music/ .github/
echo "[CHECK] Staged assets : $(git ls-files assets/ | wc -l) files"
echo "[CHECK] Staged docs   : $(git ls-files docs/ | wc -l) files"
echo "[CHECK] Staged music  : $(git ls-files public/music/ | wc -l) files"
git commit -m "Release ClipForge Studio v8.1.0 (GNU AGPLv3 + Web Hub + Assets + 10x NCS Phonk)" || true
git pull origin main --allow-unrelated-histories --no-edit -X ours 2>/dev/null || true
git push -u origin main
echo "[DONE] Semua file (termasuk assets/qris-donate.png, docs/, dan 10 MP3 Phonk) berhasil push ke $REPO_URL!"
