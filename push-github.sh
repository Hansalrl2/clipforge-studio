#!/usr/bin/env bash
set -e
REPO_URL="https://github.com/Hansalrl2/clipforge-studio.git"
echo "=== Push ClipForge Studio v21.0.0 (FULL VERSION + Security & Anti-Recode) ke GitHub ==="
if [ ! -d ".git" ]; then
  git init
  git branch -M main
fi
git remote remove origin 2>/dev/null || true
git remote add origin "$REPO_URL"

# Secret safety guard: NEVER push personal runtime credentials/keys/licenses
git rm --cached -f config/api-keys.env config/cookies.txt config/dev-license.json config/dev-orders.json .env 2>/dev/null || true

git add -A
git add -f assets/ docs/ public/music/ .github/ SECURITY.md
echo "[CHECK] Staged src/   : $(git ls-files src/ | wc -l) files"
echo "[CHECK] Staged .github: $(git ls-files .github/ | wc -l) files"
echo "[CHECK] Staged assets : $(git ls-files assets/ | wc -l) files"
echo "[CHECK] Staged music  : $(git ls-files public/music/ | wc -l) files"
git commit -m "Release ClipForge Studio v21.0.0 (Full Version + 27-File Anti-Recode Lock + Dependabot + CodeQL + CODEOWNERS)" || true
git pull origin main --allow-unrelated-histories --no-edit -X ours 2>/dev/null || true
git push -u origin main
echo "[DONE] Versi lengkap ClipForge Studio v21.0.0 + Security Suite berhasil di-push ke $REPO_URL!"
