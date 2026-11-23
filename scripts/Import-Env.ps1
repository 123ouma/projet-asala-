param([string]$Path = (Join-Path $PSScriptRoot '..\.env'))
$ErrorActionPreference = 'Stop'
if (!(Test-Path -LiteralPath $Path)) { throw "Fichier .env absent. Copiez .env.example vers .env et renseignez vos valeurs." }
foreach ($line in Get-Content -LiteralPath $Path -Encoding UTF8) {
    $trimmed = $line.Trim()
    if (!$trimmed -or $trimmed.StartsWith('#')) { continue }
    $parts = $trimmed.Split('=', 2)
    if ($parts.Count -ne 2 -or $parts[0] -notmatch '^[A-Z][A-Z0-9_]*$') { throw "Ligne .env invalide" }
    [Environment]::SetEnvironmentVariable($parts[0], $parts[1].Trim(), 'Process')
}
Write-Host 'Configuration chargée pour ce terminal.'
