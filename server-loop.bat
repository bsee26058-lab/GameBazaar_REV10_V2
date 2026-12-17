@echo off
rem Runs the GameBazaar server and starts it again if it ever stops.
title GameBazaar server
cd /d "%~dp0"
set STORAGE_CAP_GB=200
:loop
node server.js
timeout /t 5 /nobreak >nul
goto loop
