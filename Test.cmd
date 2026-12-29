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
for %%F in (WindowCheck StartupTest MarkerTest DesktopTest SliderTest Verify motion PageMotion) do (
  echo Testing %%F
  node "tests\%%F.cjs" || exit /b 1
)
set "compiler=%SystemRoot%\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
"%compiler%" /nologo /codepage:65001 /out:build\RecoveryTest.exe /r:System.Web.Extensions.dll src\CareFiles.cs tests\RecoveryTest.cs
if errorlevel 1 exit /b 1
"build\RecoveryTest.exe" || exit /b 1
"%compiler%" /nologo /codepage:65001 /out:build\UpdateTest.exe /r:System.Web.Extensions.dll /r:System.IO.Compression.dll src\CareFiles.cs src\CareUpdate.cs tests\UpdateTest.cs
if errorlevel 1 exit /b 1
"build\UpdateTest.exe" || exit /b 1
echo All offline checks passed.
exit /b 0
