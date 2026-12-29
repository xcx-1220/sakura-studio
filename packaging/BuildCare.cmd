@echo off
setlocal EnableExtensions DisableDelayedExpansion
if "%~1"=="" exit /b 2
if "%~2"=="" exit /b 2
set "src=%~f1"
set "root=%~f2"
set "compiler=%SystemRoot%\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
if not exist "%compiler%" set "compiler=%SystemRoot%\Microsoft.NET\Framework\v4.0.30319\csc.exe"
set "mode="
set "main=Sakura53.exe"
set "app=%root%"
if /i "%~3"=="portable" (
  set "mode=/define:PORTABLE /platform:x64"
  set "main=SakuraStudio.exe"
  set "app=%root%\app"
)
pushd "%app%" || exit /b 1
"%compiler%" /nologo /utf8output /target:winexe /optimize+ /codepage:65001 %mode% "/out:%root%\SakuraCare.exe" ^
 /r:System.Drawing.dll /r:System.Windows.Forms.dll /r:System.Core.dll /r:System.Web.Extensions.dll /r:System.IO.Compression.dll ^
 "/resource:%root%\%main%,restore.%main%" /resource:ShellIcon.exe,restore.ShellIcon.exe ^
 /resource:Launch.cjs,restore.Launch.cjs /resource:Session.cjs,restore.Session.cjs /resource:Check.cjs,restore.Check.cjs /resource:Health.cjs,restore.Health.cjs ^
 /resource:Design.cjs,restore.Design.cjs /resource:Content.cjs,restore.Content.cjs /resource:Bloom.css,restore.Bloom.css /resource:Desktop.css,restore.Desktop.css ^
 /resource:Pages.css,restore.Pages.css /resource:spring.css,restore.spring.css /resource:Transitions.css,restore.Transitions.css ^
 "%src%\CareUI.cs" "%src%\CareFiles.cs" "%src%\CareUpdate.cs"
if errorlevel 1 (popd & exit /b 1)
"%root%\SakuraCare.exe" --verify-files
if errorlevel 1 (popd & exit /b 1)
popd
exit /b 0
