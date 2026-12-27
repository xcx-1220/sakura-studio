@echo off
setlocal EnableExtensions DisableDelayedExpansion
cd /d "%~dp0" || exit /b 1
set "NODE_OPTIONS="
set "NODE_PATH="
node -e "if (+process.versions.node.split('.')[0] < 22) process.exit(1)" >nul 2>&1
if errorlevel 1 (
  echo Please install Node.js 22 or newer and add it to PATH.
  pause
  exit /b 1
)
call Build.cmd
if errorlevel 1 goto failed
node -e "require('./build/Design.cjs').design()"
if errorlevel 1 goto failed
start "" "build\Sakura53.exe" --start
exit /b 0
:failed
echo Build failed. Check that the folder is writable and the previous studio is closed.
pause
exit /b 1
