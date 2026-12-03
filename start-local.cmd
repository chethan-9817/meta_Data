@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js was not found. Open index.html with Live Server in VS Code.
  pause
  exit /b 1
)
echo Opening Photo Privacy Detective. Keep this window open while using the app.
node tests\serve.cjs --open
if errorlevel 1 pause
