@echo off
rem Makes GameBazaar + ngrok start by themselves whenever you sign in to Windows (no windows shown).
cd /d "%~dp0"
schtasks /Create /TN "GameBazaar" /TR "wscript.exe \"%~dp0run-public-hidden.vbs\"" /SC ONLOGON /DELAY 0000:30 /F
if errorlevel 1 (
  echo.
  echo Could not create the task. Right-click this file, choose "Run as administrator", then try again.
) else (
  echo.
  echo Done. GameBazaar will start about 30 seconds after you sign in to Windows.
  echo To test it now: double-click run-public-hidden.vbs, wait a minute, then open your ngrok link.
)
pause
