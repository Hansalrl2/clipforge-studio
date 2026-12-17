@echo off
title ClipForge Studio v6.0.0 - Windows PC / RDP Setup
echo ============================================================
echo   CLIPFORGE STUDIO v6.0.0 - Windows PC & RDP Installer
echo ============================================================
where node >nul 2>nul || (
  echo [INFO] Installing Node.js LTS via winget...
  winget install -e --id OpenJS.NodeJS.LTS --accept-source-agreements --accept-package-agreements
)
where ffmpeg >nul 2>nul || (
  echo [INFO] Installing FFmpeg via winget...
  winget install -e --id Gyan.FFmpeg --accept-source-agreements --accept-package-agreements
)
where yt-dlp >nul 2>nul || (
  echo [INFO] Installing yt-dlp via winget...
  winget install -e --id yt-dlp.yt-dlp --accept-source-agreements --accept-package-agreements
)
echo [INFO] Installing Node dependencies...
call npm install --omit=dev
echo.
echo [DONE] Setup selesai! Klik dua kali start-windows.bat untuk menjalankan ClipForge Studio.
pause
