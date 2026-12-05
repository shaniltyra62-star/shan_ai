@echo off
setlocal
cd /d "%~dp0"

where py >nul 2>nul
if errorlevel 1 (
  echo Python Launcher was not found. Install Python 3.11 or newer from https://www.python.org/downloads/ and enable the Python Launcher.
  pause
  exit /b 1
)

if not exist ".venv\Scripts\python.exe" (
  echo Creating the backend virtual environment...
  py -3 -m venv .venv
  if errorlevel 1 (
    echo Could not create the virtual environment. Confirm Python 3.11 or newer is installed.
    pause
    exit /b 1
  )
)

.venv\Scripts\python.exe -m pip install --upgrade pip
if errorlevel 1 (
  echo Could not upgrade pip. Check your internet connection and try again.
  pause
  exit /b 1
)

.venv\Scripts\python.exe -m pip install -r requirements.txt
if errorlevel 1 (
  echo Backend dependency installation failed. Review the error above and check Python compatibility.
  pause
  exit /b 1
)

if not exist ".env" (
  if not exist ".env.example" (
    echo Missing backend\.env.example. Restore the configuration template before starting SHAN.
    pause
    exit /b 1
  )
  copy /y ".env.example" ".env" >nul
  if errorlevel 1 (
    echo Could not create backend\.env from the safe template.
    pause
    exit /b 1
  )
)

.venv\Scripts\python.exe -c "from pathlib import Path; import secrets; p=Path('.env'); s=p.read_text(encoding='utf-8'); old='SHAN_API_TOKEN=replace-with-a-long-random-secret'; new='SHAN_API_TOKEN='+secrets.token_urlsafe(40); s=s.replace(old,new,1) if old in s else s; p.write_text(s,encoding='utf-8'); lines=s.splitlines(); raise SystemExit(0 if any(line.startswith('SHAN_API_TOKEN=') and line.split('=',1)[1].strip() for line in lines) else 1)"
if errorlevel 1 (
  echo Could not initialize the API token. Check SHAN_API_TOKEN in backend\.env.
  pause
  exit /b 1
)

echo.
echo SHAN Core is starting on http://127.0.0.1:8765
echo Your private API token is saved in backend\.env. Paste it into Dashboard Settings.
echo Do not share the token.
echo.
.venv\Scripts\python.exe -m uvicorn shan.main:app --host 127.0.0.1 --port 8765
if errorlevel 1 echo SHAN Core exited with an error. Review the message above.
pause
