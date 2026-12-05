@echo off
setlocal
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js 20 or newer is required. Install from https://nodejs.org/ and reopen this window.
  pause
  exit /b 1
)
where npm >nul 2>nul
if errorlevel 1 (
  echo npm was not found. Reinstall Node.js with npm included, then reopen this window.
  pause
  exit /b 1
)
where py >nul 2>nul
if errorlevel 1 (
  echo Python Launcher was not found. Install Python 3.11 or newer and enable the Python Launcher.
  pause
  exit /b 1
)

start "SHAN Core Backend" "%ComSpec%" /k "cd /d ""%~dp0backend"" && call run_shan.bat"
timeout /t 3 /nobreak >nul
start "SHAN Dashboard" "%ComSpec%" /k "cd /d ""%~dp0"" && call run_dashboard.bat"
