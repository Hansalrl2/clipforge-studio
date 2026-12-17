#!/usr/bin/env bash
# ============================================================================
#  TERMUX ULTRA DOWNLOADER 4K & CLIPPER STUDIO APP (v6.0.0)
#  Author  : Hansalrl2
#  Repo    : https://github.com/Hansalrl2/clipforge-studio
#  Socials : YT/TikTok @xihanzalidclip | SnackVideo @xihanzalid | IG @yoyocnkg
# ============================================================================
set -e
WIKI_URL="${1:-https://github.com/Hansalrl2/clipforge-studio.wiki.git}"
TMP_WIKI="./.tmp_wiki_push"
rm -rf "$TMP_WIKI"
git clone "$WIKI_URL" "$TMP_WIKI"
cp -f ./wiki/*.md "$TMP_WIKI/"
cd "$TMP_WIKI"
git add .
git commit -m "docs: publish v6.0.0 technical Wiki pages" || echo "No Wiki changes."
git push origin master || git push origin main
cd ..
rm -rf "$TMP_WIKI"
echo "Wiki live at: https://github.com/Hansalrl2/clipforge-studio/wiki"
