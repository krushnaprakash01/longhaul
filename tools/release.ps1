param([Parameter(Mandatory)][ValidateRange(1,99999)][int]$Version)
$ErrorActionPreference = 'Stop'
Push-Location "$PSScriptRoot/.."
try {
    node tools/offline.mjs | Out-Null
    if ($LASTEXITCODE) { throw 'Bundle failed' }
    foreach ($test in Get-ChildItem tests/*.mjs) {
        node $test.FullName | Out-Null
        if ($LASTEXITCODE) { throw $test.Name }
        Write-Output "Passed $($test.Name)"
    }
    $work = ".check/v$Version"
    $zip = "Longhaul-Web-$Version.zip"
    New-Item -ItemType Directory -Force $work | Out-Null
    Copy-Item 'Play Longhaul.html' "$work/index.html"
    Compress-Archive -LiteralPath "$work/index.html" -DestinationPath $zip -Force
    Expand-Archive -LiteralPath $zip -DestinationPath "$work/verify" -Force
    $hash = (Get-FileHash 'Play Longhaul.html').Hash
    if ((Get-FileHash "$work/verify/index.html").Hash -ne $hash) { throw 'ZIP mismatch' }
    Copy-Item "$work/verify/index.html" docs/index.html
    if ((Get-FileHash docs/index.html).Hash -ne $hash) { throw 'Pages mismatch' }
    Get-FileHash docs/index.html,$zip | Format-List Path,Hash
} finally {
    Pop-Location
}
