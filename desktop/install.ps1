# Puts "Start Excalibur BCR" and "Stop Excalibur BCR" on the Windows desktop (HUB-0016).
# Run again after a change in desktop/. See desktop/README.md.
$ErrorActionPreference = 'Stop'
$local = Join-Path (Split-Path -Parent $PSScriptRoot) '.local'
$launcher = Join-Path $local 'launcher'
$null = New-Item -ItemType Directory -Force $launcher
foreach ($file in 'launcher.mjs', 'pages.mjs', 'start-page.html', 'start.ico', 'stop.ico') {
    Copy-Item -LiteralPath (Join-Path $PSScriptRoot $file) -Destination $launcher -Force
}

# PostgreSQL 18 without an installer: a copy of the program files another local project already uses.
if (-not (Test-Path -LiteralPath (Join-Path $local 'pgsql\bin\pg_ctl.exe'))) {
    $source = Join-Path $env:USERPROFILE 'Bellangio-local\pgsql'
    if (-not (Test-Path -LiteralPath (Join-Path $source 'bin\pg_ctl.exe'))) {
        throw "Put the PostgreSQL 18 program files (bin, lib, share) in $local\pgsql and run this again."
    }
    Copy-Item -LiteralPath $source -Destination (Join-Path $local 'pgsql') -Recurse
}

$node = (Get-Command node.exe).Source
$shell = New-Object -ComObject WScript.Shell
foreach ($action in 'Start', 'Stop') {
    $link = $shell.CreateShortcut((Join-Path ([Environment]::GetFolderPath('Desktop')) "$action Excalibur BCR.lnk"))
    $link.TargetPath = $node
    $link.Arguments = "`"$launcher\launcher.mjs`" $($action.ToLower())"
    $link.WorkingDirectory = $launcher
    $link.IconLocation = "$launcher\$($action.ToLower()).ico,0"
    $link.Description = "$action the Excalibur BCR website, CRM and JARVIS on this PC"
    $link.Save()
    Write-Host "On the desktop: $action Excalibur BCR"
}
