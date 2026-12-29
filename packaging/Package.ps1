# Build the portable Windows x64 archive from a clean checkout.
[CmdletBinding()]
param(
    [Parameter(Mandatory=$true)] [string] $NodeArchive,
    [string] $Destination = (Join-Path $PSScriptRoot '..\dist')
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression.FileSystem
Add-Type -AssemblyName System.IO.Compression
$source = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..')).Path
$archive = (Resolve-Path -LiteralPath $NodeArchive).Path
$runtime = 'node-v22.24.0-win-x64'
$archiveHash = '4263b6f719b291ceec663d4416100e745429f3981e76eb97d362409e635e3366'
$nodeHash = 'f691be7921d1e32d13307f3ed4ef16958d2ea36b69586c5a51043cbd220ca825'
$zipName = 'Sakura-Studio-5.3-Petal-1.2-win-x64.zip'
if ((Get-FileHash -LiteralPath $archive -Algorithm SHA256).Hash -ne $archiveHash) { throw 'Unexpected Node.js distribution' }

$dest = (New-Item -ItemType Directory -Force -Path $Destination).FullName
$zip = Join-Path $dest $zipName
$sums = Join-Path $dest 'SHA256SUMS.txt'
if ((Test-Path -LiteralPath $zip) -or (Test-Path -LiteralPath $sums)) { throw 'Use a new destination for each build.' }
$stage = Join-Path $dest ('stage-' + [Guid]::NewGuid().ToString('N'))
$root = Join-Path $stage 'Sakura-Studio'
$app = Join-Path $root 'app'
$bin = Join-Path $app 'runtime'
$demo = Join-Path $root '离线预览'
$null = New-Item -ItemType Directory -Path $bin,$demo -Force

# Only the verified executable and the complete upstream license are redistributed.
$reader = [IO.Compression.ZipFile]::OpenRead($archive)
try {
    foreach ($file in 'node.exe','LICENSE') {
        $entry = $reader.GetEntry("$runtime/$file")
        if ($null -eq $entry) { throw "Missing runtime file $file" }
        [IO.Compression.ZipFileExtensions]::ExtractToFile($entry, (Join-Path $bin $file))
    }
} finally { $reader.Dispose() }
$node = Join-Path $bin 'node.exe'
if ((Get-FileHash -LiteralPath $node -Algorithm SHA256).Hash -ne $nodeHash) { throw 'Unexpected runtime executable' }
$signature = Get-AuthenticodeSignature -LiteralPath $node
if ($signature.Status -ne 'Valid' -or $signature.SignerCertificate.Subject -notmatch 'CN=OpenJS Foundation(,|$)') { throw 'Cannot verify OpenJS signing identity' }

$csc = Join-Path $env:SystemRoot 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
$exe = Join-Path $root 'SakuraStudio.exe'
$previousOptions = $env:NODE_OPTIONS
$previousNodePath = $env:NODE_PATH
$previousPath = $env:Path
Push-Location -LiteralPath $source
try {
    $env:NODE_OPTIONS = $null
    $env:NODE_PATH = $null
    & $csc /nologo /target:winexe /optimize+ /platform:x64 /codepage:65001 /define:PORTABLE "/out:$exe" /r:System.Windows.Forms.dll /r:System.Drawing.dll /r:System.Web.Extensions.dll /r:System.Core.dll src\Sakura.cs src\PaperLayer.cs src\Rose.cs src\Petals.cs packaging\Version.cs
    if ($LASTEXITCODE -ne 0) { throw 'Studio compilation failed' }
    & $csc /nologo /target:winexe /optimize+ /platform:x64 /codepage:65001 "/out:$app\ShellIcon.exe" src\ShellIcon.cs
    if ($LASTEXITCODE -ne 0) { throw 'Taskbar helper compilation failed' }
    foreach ($name in 'Launch.cjs','Session.cjs','Health.cjs','Check.cjs','Design.cjs','Content.cjs','Bloom.css','Desktop.css','Pages.css','spring.css','Transitions.css') {
        Copy-Item -LiteralPath (Join-Path 'src' $name) -Destination $app
    }
    & .\packaging\BuildCare.cmd (Join-Path $source 'src') $root 'portable'
    if ($LASTEXITCODE -ne 0) { throw 'Maintenance compilation or integrity check failed' }
    Copy-Item -LiteralPath 'packaging\原生配色.cmd' -Destination $root
    $guide = [IO.File]::ReadAllText((Join-Path $PSScriptRoot '使用说明.txt'))
    [IO.File]::WriteAllText((Join-Path $root '使用说明.txt'),($guide -replace '\r?\n',"`r`n"),[Text.UTF8Encoding]::new($true))

    # All checks must work without a system Node.js installation.
    $env:Path = "$env:SystemRoot\System32;$env:SystemRoot"
    & $node 'preview\Preview.cjs'
    if ($LASTEXITCODE -ne 0) { throw 'Preview generation failed' }
    foreach ($name in '花笺细节.html','桌面工作区.html','滑杆动效.html') {
        Copy-Item -LiteralPath (Join-Path 'preview\output' $name) -Destination $demo
    }
    foreach ($flag in '--test','--test-layer','--check-package') {
        $p = Start-Process -FilePath $exe -ArgumentList $flag -WorkingDirectory $root -WindowStyle Hidden -Wait -PassThru
        if ($p.ExitCode -ne 0) { throw "Check $flag failed with exit code $($p.ExitCode)" }
        Write-Output "Passed $flag"
    }
} finally {
    $env:Path = $previousPath
    $env:NODE_PATH = $previousNodePath
    $env:NODE_OPTIONS = $previousOptions
    Pop-Location
}

# Staging is private to this build. Never zip the checkout or a previous installation.
[IO.Compression.ZipFile]::CreateFromDirectory($root,$zip,[IO.Compression.CompressionLevel]::Optimal,$true,[Text.Encoding]::UTF8)
$sha256 = (Get-FileHash -LiteralPath $zip -Algorithm SHA256).Hash.ToLowerInvariant()
[IO.File]::WriteAllText($sums,"$sha256  $zipName`n",[Text.Encoding]::ASCII)
Write-Output "$sha256  $zip"
