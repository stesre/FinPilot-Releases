[CmdletBinding()]
param(
    [Parameter(Mandatory)]
    [ValidatePattern('^v\d{1,5}\.\d{1,5}\.\d{1,5}(-[0-9A-Za-z]+([.-][0-9A-Za-z]+)*)?$')]
    [string]$Tag,
    [Parameter(Mandatory)][string]$Archive,
    [Parameter(Mandatory)][string]$Compiler,
    [Parameter(Mandatory)][string]$OutputDirectory,
    [switch]$TestInstall
)
$ErrorActionPreference = 'Stop'
$version = $Tag.Substring(1)
$numeric = ($version -split '-',2)[0]
$zip = Get-Item -LiteralPath $Archive
if ($zip.Name -cne "FinPilot-Windows-$Tag-x64.zip") { throw 'Expected the public Windows ZIP for this tag.' }
$work = New-Item -ItemType Directory -Path (Join-Path ([IO.Path]::GetTempPath()) ("FinPilot-" + [guid]::NewGuid()))
try {
    Expand-Archive -LiteralPath $zip.FullName -DestinationPath $work.FullName
    $payload = Join-Path $work.FullName 'FinPilot'
    $info = [Diagnostics.FileVersionInfo]::GetVersionInfo("$payload\FinPilot.exe")
    if ($info.ProductVersion -cne $version -or $info.FileVersion -cne "$numeric.0") { throw 'ZIP version mismatch.' }
    foreach ($file in 'mpv\mpv.exe','mpv\finpilot-controls.lua','mpv\LICENSE.GPL','artwork\library.png') {
        if (!(Test-Path -LiteralPath "$payload\$file" -PathType Leaf)) { throw "Missing $file" }
    }
    if (Get-ChildItem $payload -Recurse -File -Include '*.cs','*.pdb','*.ps1','*.dat','settings.json') {
        throw 'The installer needs the public runtime ZIP.'
    }
    $out = New-Item -ItemType Directory -Force -Path $OutputDirectory
    & $Compiler "/DPayload=$payload" "/DProductVersion=$version" "/DNumericVersion=$numeric" "/O$($out.FullName)" "$PSScriptRoot\FinPilot.iss"
    if ($LASTEXITCODE) { throw 'Inno Setup compilation failed.' }
    $setup = Get-Item -LiteralPath "$($out.FullName)\FinPilot-Windows-$Tag-x64-Setup.exe"
    if (!$TestInstall) { return }
    $target = Join-Path $work.FullName 'installed'
    $options = @('/VERYSILENT','/SUPPRESSMSGBOXES','/NORESTART','/NOICONS','/SP-')
    # Only run this test on a clean, disposable Windows runner.
    $key = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\FinPilot.Windows_is1'
    if (Test-Path $key) { throw 'The test requires a clean runner.' }
    $process = Start-Process $setup.FullName -ArgumentList ($options + @("/DIR=""$target""")) -Wait -PassThru
    if ($process.ExitCode -ne 0 -or !(Test-Path $key)) { throw 'Installer smoke test failed.' }
    foreach ($file in Get-ChildItem -LiteralPath $payload -File -Recurse) {
        $dest = Join-Path $target $file.FullName.Substring($payload.Length+1)
        if ((Get-FileHash -LiteralPath $dest).Hash -ne (Get-FileHash -LiteralPath $file.FullName).Hash) {
            throw "File differs after install: $dest"
        }
    }
    $process = Start-Process "$target\FinPilot.exe" -ArgumentList '--self-test' -WorkingDirectory $target -Wait -PassThru
    if ($process.ExitCode -ne 0 -or !(Select-String -Path "$target\self-test-result.txt" -Pattern '^PASS:')) { throw 'Installed client failed self-test.' }
    $process = Start-Process "$target\unins000.exe" -ArgumentList $options -Wait -PassThru
    if ($process.ExitCode -ne 0 -or (Test-Path "$target\FinPilot.exe") -or (Test-Path $key)) { throw 'Uninstall test failed.' }
} finally {
    Remove-Item -LiteralPath $work.FullName -Recurse -Force
}
