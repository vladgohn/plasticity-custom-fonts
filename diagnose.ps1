$ErrorActionPreference = 'Stop'
$ProjectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
& node (Join-Path $ProjectRoot 'src\cli.js') --diagnose
if ($LASTEXITCODE -ne 0) {
    throw "Diagnosis failed with exit code $LASTEXITCODE."
}
