@echo off
title ClipForge Studio v6.0.0 - Running on http://localhost:3000
set HOST=0.0.0.0
set PORT=3000
start "" http://localhost:3000
node server.js
pause
