@echo off
title GameBazaar public link
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed. Get the LTS version from https://nodejs.org then run this again.
  pause
  exit /b 1
)
if exist link.txt del link.txt
if exist tunnel.log del tunnel.log
if exist tunnel2.log del tunnel2.log
start "GameBazaar server (keep open)" cmd /k node server.js
timeout /t 2 /nobreak >nul

rem ---- Option 1: localhost.run (uses the ssh that comes with Windows, nothing to download) ----
where ssh >nul 2>nul
if errorlevel 1 goto cloudflare
echo Opening the public link (option 1), this takes a few seconds...
start /b "" ssh -o StrictHostKeyChecking=no -o UserKnownHostsFile=NUL -o ServerAliveInterval=30 -o ExitOnForwardFailure=yes -R 80:localhost:3000 nokey@localhost.run > tunnel2.log 2>&1
set /a tries=0
:wait2
timeout /t 2 /nobreak >nul
powershell -NoProfile -Command "$m=Select-String -Path tunnel2.log -Pattern 'https://(?!admin\.|localhost\.run)[a-z0-9-]+\.(lhr\.life|localhost\.run)' -ErrorAction SilentlyContinue | Select-Object -First 1; if($m){$m.Matches[0].Value | Set-Content -NoNewline link.txt}"
if exist link.txt goto found
set /a tries+=1
if %tries% lss 12 goto wait2
echo Option 1 did not answer. Trying option 2...
taskkill /f /im ssh.exe >nul 2>nul

:cloudflare
rem ---- Option 2: Cloudflare quick tunnel ----
if exist cloudflared.exe for %%F in (cloudflared.exe) do if %%~zF LSS 1000000 del cloudflared.exe
if not exist cloudflared.exe (
  echo Downloading the Cloudflare tunnel tool, about 40 MB...
  powershell -NoProfile -Command "[Net.ServicePointManager]::SecurityProtocol=[Net.SecurityProtocolType]::Tls12; try { Invoke-WebRequest -UseBasicParsing -Uri 'https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-windows-amd64.exe' -OutFile 'cloudflared.exe' } catch { Remove-Item -Force cloudflared.exe -ErrorAction SilentlyContinue }"
)
if not exist cloudflared.exe (
  echo Could not download it (GitHub may be blocked on this network).
  goto failed
)
echo Opening the public link (option 2)...
start /b "" cloudflared.exe tunnel --no-autoupdate --url http://localhost:3000 > tunnel.log 2>&1
set /a tries=0
:wait
timeout /t 2 /nobreak >nul
powershell -NoProfile -Command "$m=Select-String -Path tunnel.log -Pattern 'https://(?!api\.)[a-z0-9-]+\.trycloudflare\.com' -ErrorAction SilentlyContinue | Select-Object -First 1; if($m){$m.Matches[0].Value | Set-Content -NoNewline link.txt}"
if exist link.txt goto found
set /a tries+=1
if %tries% lss 10 goto wait
taskkill /f /im cloudflared.exe >nul 2>nul

:failed
echo.
echo Could not get a public link on this network. What the tunnels said:
if exist tunnel2.log type tunnel2.log
if exist tunnel.log type tunnel.log
echo.
echo Try a phone hotspot, or send me the text above.
echo (The site still works on this computer at http://localhost:3000)
pause
exit /b 1

:found
set /p LINK=<link.txt
echo %LINK%| clip
echo.
echo ================================================================
echo   SEND THIS LINK TO YOUR FRIEND (already copied to clipboard):
echo.
echo       %LINK%
echo.
echo   Keep BOTH windows open. Closing either one stops the link.
echo   The link is new every time you start this.
echo ================================================================
echo.
pause
taskkill /f /im cloudflared.exe >nul 2>nul
taskkill /f /im ssh.exe >nul 2>nul
