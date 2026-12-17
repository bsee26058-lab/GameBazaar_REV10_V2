@echo off
rem Stops GameBazaar from starting by itself. (Use stop-gamebazaar.bat to stop it right now.)
schtasks /Delete /TN "GameBazaar" /F
pause
