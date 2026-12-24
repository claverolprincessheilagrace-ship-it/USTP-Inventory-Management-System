@echo off
setlocal
cd /d "%~dp0"
echo USTP Jasaan - Inventory deployment
docker info --format "{{.ServerVersion}}" >nul
if errorlevel 1 (
 echo Open Docker Desktop and wait for Engine running, then try again.
 pause
 exit /b 1
)
docker compose up --build -d --wait
if errorlevel 1 goto failed
curl.exe --fail --silent --show-error --max-time 10 http://127.0.0.1:3389/ -o NUL
if errorlevel 1 goto failed
echo Inventory ready at http://127.0.0.1:3389/
start "" "http://127.0.0.1:3389/"
exit /b 0
:failed
echo Deployment could not be verified.
docker compose ps -a
docker compose logs --tail 15 app
pause
exit /b 1
