[CmdletBinding()]
param(
    [Parameter(Mandatory = $true, Position = 0, ValueFromRemainingArguments = $true)]
    [string[]] $FontPath,

    [string] $Target,

    [switch] $NoOverwrite
)

$ErrorActionPreference = 'Stop'
$ProjectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$Cli = Join-Path $ProjectRoot 'src\cli.js'
$NodeModules = Join-Path $ProjectRoot 'node_modules'

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    throw 'Node.js 18 or newer is required.'
}

if (-not (Test-Path -LiteralPath $NodeModules)) {
    throw "Dependencies are not installed. Run 'npm install' in $ProjectRoot first."
}

$Arguments = @($Cli, '--install')
if (-not $NoOverwrite) {
    $Arguments += '--force'
}
if ($Target) {
    $Arguments += @('--target', $Target)
}
$Arguments += $FontPath

& node @Arguments
if ($LASTEXITCODE -ne 0) {
    throw "Font installation failed with exit code $LASTEXITCODE."
}
