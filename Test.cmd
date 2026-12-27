@echo off
setlocal EnableExtensions DisableDelayedExpansion
cd /d "%~dp0" || exit /b 1
set "NODE_OPTIONS="
set "NODE_PATH="
call Build.cmd
if errorlevel 1 exit /b 1
"build\Sakura53.exe" --test-layer
if errorlevel 1 exit /b 1
node tests\PackageCheck.cjs || exit /b 1
node preview\Preview.cjs || exit /b 1
for %%F in (WindowCheck DesktopTest SliderTest Verify motion PageMotion) do (
  echo Testing %%F
  node "tests\%%F.cjs" || exit /b 1
)
echo All offline checks passed.
exit /b 0
