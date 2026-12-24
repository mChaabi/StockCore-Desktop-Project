@echo off
setlocal
cd /d "%~dp0"
echo Veloura - Abre http://127.0.0.1:8080 cuando aparezca VELOURA_PORT.
echo Para detener el servidor pulsa Ctrl+C.
java -jar bin\veloura.jar
if errorlevel 1 pause
