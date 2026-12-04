@echo off
setlocal
cd /d "%~dp0"
if not exist .venv (
  py -3 -m venv .venv
  if errorlevel 1 (
    echo Python 3.11 or newer is required. Install it from https://www.python.org/downloads/
    pause
    exit /b 1
  )
)
call .venv\Scripts\activate
python -m pip install --upgrade pip
pip install -r requirements.txt
if errorlevel 1 (
  echo Dependency installation failed.
  pause
  exit /b 1
)
if not exist .env copy .env.example .env >nul
python -c "from pathlib import Path; import secrets; p=Path('.env'); s=p.read_text(encoding='utf-8'); old='replace-with-a-long-random-secret'; s=s.replace(old,secrets.token_urlsafe(40)); p.write_text(s,encoding='utf-8')"
echo.
echo SHAN Core is starting on http://127.0.0.1:8765
echo Your private API token is saved in backend\.env. Paste it into Dashboard Settings.
echo Do not share the token.
echo.
python -m uvicorn shan.main:app --host 127.0.0.1 --port 8765
pause
