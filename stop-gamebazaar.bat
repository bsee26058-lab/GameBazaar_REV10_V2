@echo off
rem Stops the server and ngrok, including when they run hidden.
rem First stop the little loops that would restart them, then the programs.
powershell -NoProfile -Command "Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -match 'server-loop.bat|ngrok-loop.bat|run-public-hidden.vbs' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }"
taskkill /f /im ngrok.exe >nul 2>nul
taskkill /f /im node.exe >nul 2>nul
echo GameBazaar and ngrok are stopped.
pause
