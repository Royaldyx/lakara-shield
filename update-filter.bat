@echo off
title Update filter Lakara Shield
cd /d "%~dp0"
where node >nul 2>nul || (echo [!] Butuh Node.js 22 ke atas: https://nodejs.org & pause & exit /b 1)
call npm install --no-audit --no-fund || (echo [!] Gagal install, cek internet & pause & exit /b 1)
call npm run update-filter || (echo [!] Gagal rakit & pause & exit /b 1)
echo.
echo  Terakhir: buka chrome://extensions lalu klik ikon reload di Lakara Shield.
pause
