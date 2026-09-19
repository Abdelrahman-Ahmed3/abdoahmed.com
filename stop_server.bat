@echo off
setlocal

rem Always run from the folder containing this file.
cd /d "%~dp0"

where npm >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed or npm is not available.
  pause
  exit /b 1
)

echo Stopping the website development server...
call npm run astro -- dev stop
if errorlevel 1 (
  echo.
  echo The server could not be stopped, or it was not running.
  pause
  exit /b 1
)

echo.
echo The website development server has stopped.
pause

