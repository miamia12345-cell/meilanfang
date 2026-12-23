@echo off
cd /d "%~dp0"
where node.exe >nul 2>nul
if %errorlevel%==0 (
  start "Mei Map Local Server" /D "%~dp0" node.exe start-server.js
  timeout /t 2 /nobreak >nul
  start "" "http://127.0.0.1:8765/"
  exit /b 0
)
where py.exe >nul 2>nul
if %errorlevel%==0 (
  start "Mei Map Local Server" /D "%~dp0" py.exe -3 -m http.server 8765 --bind 127.0.0.1
  timeout /t 2 /nobreak >nul
  start "" "http://127.0.0.1:8765/"
  exit /b 0
)
where python.exe >nul 2>nul
if %errorlevel%==0 (
  start "Mei Map Local Server" /D "%~dp0" python.exe -m http.server 8765 --bind 127.0.0.1
  timeout /t 2 /nobreak >nul
  start "" "http://127.0.0.1:8765/"
  exit /b 0
)
echo This launcher needs Node.js or Python on this computer.
echo You can still open index.html to use the local schematic map.
pause
