@echo off
setlocal
cd /d "%~dp0frontend"
call npm ci || exit /b 1
call npm run build || exit /b 1
cd ..
call mvn clean package || exit /b 1
if not exist bin mkdir bin
copy /Y servidor\target\veloura.jar bin\veloura.jar || exit /b 1
