@echo off
cd /d "%~dp0"
if not exist node_modules (
  call npm.cmd ci
  if errorlevel 1 goto masalah
)
call npm.cmd run build
if errorlevel 1 goto masalah
node server.mjs --open
if not errorlevel 1 exit /b
:masalah
echo Cek pesan di atas. Bila aplikasi sudah berjalan, buka http://127.0.0.1:6006
pause