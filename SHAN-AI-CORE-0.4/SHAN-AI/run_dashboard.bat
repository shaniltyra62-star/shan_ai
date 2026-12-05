@echo off
setlocal
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js 20 or newer is required. Install it from https://nodejs.org/ and reopen this window.
  pause
  exit /b 1
)
where npm >nul 2>nul
if errorlevel 1 (
  echo npm was not found. Reinstall Node.js with npm included, then reopen this window.
  pause
  exit /b 1
)

if not exist "node_modules" (
  echo Installing dashboard dependencies with npm. This may take a few minutes...
  if exist "package-lock.json" (
    call npm ci
  ) else (
    echo No package-lock.json is present yet; using npm install until the lockfile is generated.
    call npm install
  )
  if errorlevel 1 (
    echo Dashboard dependency installation failed. Check the npm output above.
    pause
    exit /b 1
  )
)

call npm run dev
if errorlevel 1 echo Dashboard exited with an error. Review the message above.
pause
