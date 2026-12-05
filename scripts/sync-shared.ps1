# Copies the hub's shared files into the sibling repositories (ADR-0001).
# Run from anywhere:  powershell -File scripts\sync-shared.ps1
# It only copies files and writes docs/shared/SYNCED-FROM.md; it never commits or pushes.
# Review the diff in each repo, then commit: chore(harness): sync shared files from hub <sha>

$ErrorActionPreference = 'Stop'
$hub = Split-Path -Parent $PSScriptRoot
$parent = Split-Path -Parent $hub
$siblings = @('construction-Exc-BCR-CRM', 'construction-Exc-BCR-SmartSys-Inv', 'construction-Exc-BCR-JARVIS')
$shared = @('docs\shared', 'templates', '.claude\agents', '.github')

$sha = (git -C $hub rev-parse --short HEAD).Trim()
$dirty = git -C $hub status --porcelain -- $shared
if ($dirty) { throw "Hub has uncommitted changes in shared files. Commit them first." }

foreach ($name in $siblings) {
    $target = Join-Path $parent $name
    if (-not (Test-Path (Join-Path $target '.git'))) {
        Write-Warning "Skipped $name : no clone at $target"
        continue
    }
    foreach ($rel in $shared) {
        $src = Join-Path $hub $rel
        $dst = Join-Path $target $rel
        if (Test-Path $dst) { Remove-Item -Recurse -Force $dst }
        New-Item -ItemType Directory -Force -Path (Split-Path -Parent $dst) | Out-Null
        Copy-Item -Recurse -Force $src $dst
    }
    $note = "# Synced from the hub`n`nThese files are copies. Edit them only in construction-Excalibur-BCR-2027.`n`nHub commit: $sha`nSynced: $(Get-Date -Format 'yyyy-MM-dd HH:mm')`n"
    Set-Content -Encoding utf8 -Path (Join-Path $target 'docs\shared\SYNCED-FROM.md') -Value $note
    Write-Host "Synced $name from hub $sha"
}
