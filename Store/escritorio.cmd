@echo off
setlocal
cd /d "%~dp0frontend"
if not exist node_modules\electron\dist\electron.exe (
  call npm ci || goto error
  node node_modules\electron\install.js || goto error
)
call npm run desktop || goto error
exit /b 0
:error
pause
exit /b 1
