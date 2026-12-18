@echo off
title ClipForge Studio v12.0.0 - Check Update
cd /d "%~dp0"
for /f "delims=" %%v in ('node -p "require('./package.json').version"') do set LOCAL_VER=%%v
for /f "delims=" %%r in ('curl -fsSL https://raw.githubusercontent.com/Hansalrl2/clipforge-studio/main/package.json ^| node -e "const d=require('fs').readFileSync(0,'utf8');console.log(JSON.parse(d).version)"') do set REMOTE_VER=%%r
echo ==================================================
echo   ClipForge Studio - Check Update (Windows)
echo   Versi Terpasang : v%LOCAL_VER%
echo   Versi Terbaru   : v%REMOTE_VER%
echo ==================================================
set /p ANS=Update sekarang langsung dari terminal? [y/ya / n]: 
if /I not "%ANS%"=="y" if /I not "%ANS%"=="ya" if /I not "%ANS%"=="yes" (
  echo Update dibatalkan.
  pause
  exit /b 0
)
git fetch origin main --depth=1
git reset --hard origin/main
call npm install --omit=dev
call npm run check
echo [DONE] Update selesai!
pause
