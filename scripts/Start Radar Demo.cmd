@echo off
setlocal
cd /d "%~dp0" || exit /b 1
set "RADAR_DATA_DIR=%CD%\data"
echo Open http://127.0.0.1:8000 in your browser when the server is ready.
echo Press Ctrl+C to stop the demo.
"runtime\python.exe" -B -u "apps\backend\manage.py" runserver 127.0.0.1:8000 --noreload --insecure
if errorlevel 1 pause
