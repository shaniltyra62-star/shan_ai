@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js 20 or newer is required. Install from https://nodejs.org/
  pause
  exit /b 1
)
if not exist node_modules (
  echo Installing dashboard dependencies for the first run...
  npm install
  if errorlevel 1 (
    echo Dashboard dependency installation failed.
    pause
    exit /b 1
  )
)
npm run dev
pause
