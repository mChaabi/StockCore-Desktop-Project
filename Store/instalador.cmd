@echo off
setlocal
cd /d "%~dp0"
call compilar.cmd || goto error
cd frontend
node node_modules\electron\install.js || goto error
call npm run dist || goto error
echo Instalador en frontend\release
pause
exit /b 0
:error
pause
exit /b 1
