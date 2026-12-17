@echo off
setlocal EnableExtensions
title GameBazaar - common game runtimes
cd /d "%~dp0"

rem ---- ask for administrator rights once ----
net session >nul 2>&1
if errorlevel 1 (
  echo This installs DirectX and Visual C++ runtimes, so it needs administrator rights.
  echo Click Yes when Windows asks.
  powershell -NoProfile -Command "Start-Process -FilePath '%~f0' -Verb RunAs"
  exit /b
)

set "LOG=%~dp0install-log.txt"
>"%LOG%" echo GameBazaar runtimes install, %date% %time%
set /a GOOD=0
set /a BAD=0
set /a SKIP=0
echo.
echo Installing common runtimes. This can take several minutes.
echo Please do not close this window.
echo.

for /r "%~dp0" %%F in (*.exe *.msi) do call :one "%%F"

echo.
echo ------------------------------------------------------------
echo Finished.  Installed: %GOOD%    Problems: %BAD%    Skipped: %SKIP%
echo Details are saved in install-log.txt in this folder.
echo If a game still does not start, restart the PC once and try again.
echo ------------------------------------------------------------
pause
exit /b 0

:one
set "P=%~1"
set "N=%~nx1"
if /i "%~x1"==".msi" goto :msi
echo %N%| findstr /i /r "^directx.*redist" >nul
if not errorlevel 1 goto :dxpack
echo %N%| findstr /i /r "^dxsetup" >nul
if not errorlevel 1 goto :dxsetup
echo %N%| findstr /i /r "^dxwebsetup" >nul
if not errorlevel 1 goto :dxweb
echo %N%| findstr /i /r "^dotnetfx" >nul
if not errorlevel 1 goto :netfx
echo %N%| findstr /i /r "^vcredist_x86 ^vcredist_x64" >nul
if not errorlevel 1 goto :vcold
echo %N%| findstr /i /r "^vc.*redist ^ndp ^dotnet ^windowsdesktop ^aspnetcore" >nul
if not errorlevel 1 goto :vc
echo %N%| findstr /i /r "^oalinst" >nul
if not errorlevel 1 goto :oal
goto :skip

:msi
echo Installing %N% ...
start "" /wait msiexec /i "%P%" /qn /norestart
call :done %errorlevel%
goto :eof

:dxpack
echo Installing DirectX (June 2010) from %N% ...
rd /s /q "%SystemDrive%\gb_dx" >nul 2>&1
start "" /wait "%P%" /Q /T:%SystemDrive%\gb_dx
if not exist "%SystemDrive%\gb_dx\DXSETUP.exe" (
  call :done 9009
  goto :eof
)
start "" /wait "%SystemDrive%\gb_dx\DXSETUP.exe" /silent
call :done %errorlevel%
rd /s /q "%SystemDrive%\gb_dx" >nul 2>&1
goto :eof

:dxsetup
echo Installing DirectX from %N% ...
start "" /wait "%P%" /silent
call :done %errorlevel%
goto :eof

:dxweb
echo Installing DirectX files from %N% (this one needs internet) ...
start "" /wait "%P%" /Q
call :done %errorlevel%
goto :eof

:netfx
echo Skipped %N% (the .NET Framework 4 is already part of Windows 10 and 11).
>>"%LOG%" echo   skipped %N% already built into Windows
set /a SKIP+=1
goto :eof

:vcold
echo Installing %N% ...
start "" /wait "%P%" /q
call :isok %errorlevel%
if "%OK%"=="1" goto :good
start "" /wait "%P%" /q /norestart
call :done %errorlevel%
goto :eof

:vc
echo Installing %N% ...
start "" /wait "%P%" /install /quiet /norestart
call :isok %errorlevel%
if "%OK%"=="1" goto :good
start "" /wait "%P%" /q /norestart
call :isok %errorlevel%
if "%OK%"=="1" goto :good
start "" /wait "%P%" /Q
call :done %errorlevel%
goto :eof
:good
call :done 0
goto :eof

:oal
echo Installing %N% ...
start "" /wait "%P%" /s
call :done %errorlevel%
goto :eof

:skip
echo Skipped %N% (not a known runtime installer, run it by hand if a game needs it).
>>"%LOG%" echo   skipped %N% unknown installer
set /a SKIP+=1
goto :eof

:isok
set "OK=0"
if "%~1"=="0" set "OK=1"
if "%~1"=="3010" set "OK=1"
if "%~1"=="1641" set "OK=1"
if "%~1"=="1638" set "OK=1"
if "%~1"=="5100" set "OK=1"
goto :eof

:done
call :isok %~1
if "%OK%"=="1" (
  set /a GOOD+=1
  echo   done
  >>"%LOG%" echo   ok %N% code %~1
) else (
  set /a BAD+=1
  echo   PROBLEM, code %~1
  >>"%LOG%" echo   PROBLEM %N% code %~1
)
goto :eof
