@echo off
setlocal EnableExtensions DisableDelayedExpansion
cd /d "%~dp0" || exit /b 1
set "NODE_OPTIONS="
set "NODE_PATH="
node preview\Preview.cjs
if errorlevel 1 (
  echo Could not generate the offline previews. Please check Node.js and the source files.
  pause
  exit /b 1
)
start "" "preview\output"
exit /b 0
