@echo off
where ollama >nul 2>nul
if errorlevel 1 (
  echo Ollama is not installed.
  echo Install it from https://ollama.com/download and run this script again.
  pause
  exit /b 1
)
echo Downloading the small SHAN local model: qwen2.5:1.5b
ollama pull qwen2.5:1.5b
pause
