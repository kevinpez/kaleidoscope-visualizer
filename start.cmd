@echo off
rem Serves this folder to this computer only, then opens the page.
cd /d "%~dp0"
start "" http://localhost:8137/
echo Kaleidoscope is running at http://localhost:8137/
echo Close this window to stop it.
py -m http.server 8137 --bind 127.0.0.1
