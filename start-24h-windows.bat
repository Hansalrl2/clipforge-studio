@echo off
title ClipForge Studio v12.0.0 - 24/7 Auto-Restart Mode
set HOST=0.0.0.0
set PORT=3000
echo Starting ClipForge Studio 24/7 Auto-Restart Mode on http://localhost:%PORT% ...
start "" http://localhost:%PORT%
:loop
node server.js
echo [24/7 WATCHDOG] Server stopped. Auto-restarting in 3 seconds...
timeout /t 3 /nobreak >nul
goto loop
