@echo off
setlocal
cd /d "%~dp0"
where ollama >nul 2>nul
if errorlevel 1 (
  echo Ollama is not installed or is not on PATH.
  echo Install it from https://ollama.com/download, then reopen this script.
  pause
  exit /b 1
)
echo Downloading the optional local model: qwen2.5:1.5b
ollama pull qwen2.5:1.5b
if errorlevel 1 (
  echo The model download failed. Check that Ollama is running and try again.
  pause
  exit /b 1
)
echo Model download completed.
pause
