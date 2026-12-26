@echo off
rem Windows: serves this folder to this computer only, then opens the page. Close this window to stop it.
cd /d "%~dp0"
where py >nul 2>nul && goto python
where node >nul 2>nul && goto node
echo Install Python (python.org) or Node.js (nodejs.org) first, then run this again.
pause
goto :eof
:python
start "" http://localhost:8137/
echo Kaleidoscope is running at http://localhost:8137/
echo Close this window to stop it.
py -m http.server 8137 --bind 127.0.0.1
goto :eof
:node
node scripts\serve.mjs
