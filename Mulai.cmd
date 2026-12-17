@echo off
cd /d "%~dp0"
if not exist node_modules call npm.cmd ci || exit /b
call npm.cmd run build || (pause & exit /b)
start "" "http://127.0.0.1:6006"
node server.mjs
pause