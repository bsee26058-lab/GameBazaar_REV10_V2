' Starts GameBazaar and ngrok with no windows showing.
Set sh = CreateObject("WScript.Shell")
here = Left(WScript.ScriptFullName, InStrRev(WScript.ScriptFullName, "\"))
sh.Run "cmd /c """ & here & "server-loop.bat""", 0, False
WScript.Sleep 4000
sh.Run "cmd /c """ & here & "ngrok-loop.bat""", 0, False
