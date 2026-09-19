@echo off
setlocal

rem Always run from the folder containing this file.
cd /d "%~dp0"

where npm >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed or npm is not available.
  echo Install Node.js 22.19 or newer, then run this file again.
  echo https://nodejs.org/
  pause
  exit /b 1
)

node -e "const [major, minor] = process.versions.node.split('.').map(Number); process.exit(major > 22 || (major === 22 && minor >= 19) ? 0 : 1)"
if errorlevel 1 (
  echo This project needs Node.js 22.19 or newer.
  echo Your version is:
  node --version
  echo.
  echo Download the current LTS version from https://nodejs.org/
  pause
  exit /b 1
)

if not exist "node_modules\" (
  echo Installing project dependencies...
  call npm install
  if errorlevel 1 (
    echo.
    echo Dependency installation failed.
    pause
    exit /b 1
  )
)

echo Starting the portfolio editor...
start "Portfolio Editor Server" /D "%~dp0" cmd /k "npm run editor"

rem Give the editor a moment to start before opening it.
timeout /t 2 /nobreak >nul
start "" "http://127.0.0.1:4322/"

echo The editor opened in your browser.
echo Close the "Portfolio Editor Server" window when you are finished.
timeout /t 4 /nobreak >nul

