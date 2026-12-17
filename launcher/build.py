#!/usr/bin/env python3
# Builds GameBazaar-Launcher.cmd: a tiny batch header plus the PowerShell program, in ONE file.
import os
here = os.path.dirname(os.path.abspath(__file__))
header = r'''@echo off
setlocal
set "GB_SELF=%~f0"
set "GB_ARG=%~1"
if "%GB_ARG%"=="" set "GB_ARG=@@EMBED@@"
start "" /min powershell -NoProfile -STA -ExecutionPolicy Bypass -WindowStyle Hidden -Command "$s=[IO.File]::ReadAllText($env:GB_SELF);$i=$s.IndexOf('#'+'PS#');Invoke-Expression ($s.Substring($i+4))"
exit /b
#PS#
'''
ps = open(os.path.join(here, 'launcher.ps1'), encoding='ascii').read()
out = (header + ps).replace('\r\n', '\n').replace('\n', '\r\n')
open(os.path.join(here, 'GameBazaar-Launcher.cmd'), 'w', encoding='ascii', newline='').write(out)
print('built', len(out), 'bytes; marker count:', out.count('#PS#'))
