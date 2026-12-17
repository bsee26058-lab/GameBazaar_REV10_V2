@echo off
title GameBazaar server
cd /d "%~dp0"
set STORAGE_CAP_GB=200
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed. Get the LTS version from https://nodejs.org then run this again.
  pause
  exit /b 1
)
node server.js
pause
