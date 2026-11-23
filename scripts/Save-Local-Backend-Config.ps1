$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path $PSScriptRoot -Parent
New-Item -ItemType Directory -Path (Join-Path $projectRoot '.local') -Force | Out-Null
$psql = 'C:\Program Files\PostgreSQL\16\bin\psql.exe'
while ($true) {
    Write-Host 'Utilisez un compte POSTGRESQL. Le compte Windows ou le compte de connexion au site ne convient pas.'
    $user = (Read-Host 'Utilisateur PostgreSQL [postgres]').Trim()
    if (!$user) { $user = 'postgres' }
    $password = Read-Host "Mot de passe PostgreSQL de $user (saisie masquée)" -AsSecureString
    $pointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($password)
    try { $env:PGPASSWORD = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($pointer) }
    finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($pointer) }
    $ErrorActionPreference = 'Continue'
    $null = & $psql -X -w -h localhost -p 5432 -U $user -d postgres -Atc 'SELECT 1;' 2> (Join-Path $projectRoot '.local\postgres-config-check.log')
    $checkCode = $LASTEXITCODE
    $ErrorActionPreference = 'Stop'
    $env:PGPASSWORD = $null
    if ($checkCode -eq 0) { break }
    Write-Host 'Accès PostgreSQL refusé. Vérifiez le compte et son mot de passe PostgreSQL, puis recommencez ou fermez cette fenêtre.' -ForegroundColor Yellow
}
$randomBytes = New-Object byte[] 32
$rng = [Security.Cryptography.RandomNumberGenerator]::Create()
try { $rng.GetBytes($randomBytes) } finally { $rng.Dispose() }
$jwt = ConvertTo-SecureString ([Convert]::ToBase64String($randomBytes)) -AsPlainText -Force
[PSCustomObject]@{ Url='jdbc:postgresql://localhost:5432/hotel'; User=$user; Port=8081; Password=$password; Jwt=$jwt } |
    Export-Clixml -LiteralPath (Join-Path $projectRoot '.local\backend.local.clixml')
Write-Host 'Connexion PostgreSQL vérifiée. Configuration chiffrée enregistrée pour votre compte Windows.' -ForegroundColor Green
Write-Host 'Vous pouvez fermer cette fenêtre. Aucun secret ne doit être envoyé dans le chat.'
