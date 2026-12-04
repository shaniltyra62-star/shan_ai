@echo off
cd /d "%~dp0"
start "SHAN Core Backend" cmd /k "cd /d backend && run_shan.bat"
timeout /t 3 /nobreak >nul
start "SHAN Desktop Dashboard" cmd /k "run_dashboard.bat"
