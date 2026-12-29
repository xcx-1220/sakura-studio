@echo off
setlocal EnableExtensions DisableDelayedExpansion
cd /d "%~dp0" || exit /b 1
set "compiler=%SystemRoot%\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
if not exist "%compiler%" set "compiler=%SystemRoot%\Microsoft.NET\Framework\v4.0.30319\csc.exe"
if not exist "%compiler%" (
  echo Microsoft .NET Framework 4.x compiler not found.
  exit /b 1
)
if not exist "build\" mkdir "build"
if not exist "build\" exit /b 1
"%compiler%" /nologo /target:winexe /optimize+ /codepage:65001 /out:build\Sakura53.exe /r:System.Windows.Forms.dll /r:System.Drawing.dll /r:System.Web.Extensions.dll /r:System.Core.dll src\Sakura.cs src\PaperLayer.cs src\Rose.cs src\Petals.cs
if errorlevel 1 exit /b 1
"%compiler%" /nologo /target:winexe /optimize+ /codepage:65001 /out:build\ShellIcon.exe src\ShellIcon.cs
if errorlevel 1 exit /b 1
for %%F in (Check.cjs Health.cjs Content.cjs Design.cjs Launch.cjs Session.cjs Bloom.css Desktop.css Pages.css spring.css Transitions.css) do (
  copy /b /y "src\%%F" "build\%%F" >nul || exit /b 1
)
call packaging\BuildCare.cmd "src" "build"
if errorlevel 1 exit /b 1
"build\Sakura53.exe" --test
if errorlevel 1 (
  echo Self-test failed. No client settings changed.
  exit /b 1
)
echo Sakura Studio built and self-tested in build\
exit /b 0
