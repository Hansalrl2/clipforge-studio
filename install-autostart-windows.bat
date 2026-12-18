@echo off
title ClipForge Studio v12.0.0 - Windows Auto-Start Installer
set "APP_DIR=%~dp0"
set "STARTUP=%APPDATA%\Microsoft\Windows\Start Menu\Programs\Startup\ClipForgeStudio.vbs"
echo Set WshShell = CreateObject("WScript.Shell") > "%STARTUP%"
echo WshShell.Run "cmd /c cd /d ""%APP_DIR%"" && node server.js", 0, False >> "%STARTUP%"
echo [OK] Auto-start Windows terpasang di: %STARTUP%
echo Server ClipForge Studio akan otomatis jalan di background setiap PC/RDP menyala!
pause
