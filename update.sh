#!/usr/bin/env bash
# ============================================================================
#  TERMUX ULTRA DOWNLOADER 4K & CLIPPER STUDIO APP (v6.0.0 — 100% FREE)
#  Author  : Hansalrl2
#  Repo    : https://github.com/Hansalrl2/clipforge-studio
#  Socials : YT/TikTok @xihanzalidclip | SnackVideo @xihanzalid | IG @yoyocnkg
# ============================================================================
set -e
echo "Updating repository, yt-dlp, and npm dependencies..."
git pull origin main || true
pip install -U yt-dlp
npm install
echo "Update selesai! Jalankan: bash start.sh"
