@echo off
rem Runs ngrok with your free address and starts it again if it ever stops.
rem Change the address on the next line if yours is different.
set NGROK_DOMAIN=amused-antler-skincare.ngrok-free.dev
title GameBazaar ngrok
cd /d "%~dp0"
:loop
ngrok http --url=%NGROK_DOMAIN% 3000
timeout /t 5 /nobreak >nul
goto loop
