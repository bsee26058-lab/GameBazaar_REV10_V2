@echo off
rem Starts GameBazaar and ngrok together, each in a small minimized window.
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed. Get the LTS version from https://nodejs.org
  pause
  exit /b 1
)
where ngrok >nul 2>nul
if errorlevel 1 (
  echo ngrok is not installed or not signed in yet. Set it up first, then run this again.
  pause
  exit /b 1
)
start "GameBazaar server" /min "%~dp0server-loop.bat"
timeout /t 4 /nobreak >nul
start "GameBazaar ngrok" /min "%~dp0ngrok-loop.bat"
exit /b 0
