param([switch]$Foreground)
$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path $PSScriptRoot -Parent
Set-Location -LiteralPath $projectRoot
$localDir = Join-Path $projectRoot '.local'
New-Item -ItemType Directory -Path $localDir -Force | Out-Null
$credentialFile = Join-Path $localDir 'backend.local.clixml'
$statusFile = Join-Path $localDir 'backend-launch-status.json'
function Status([string]$state, [string]$message) {
    @{ state=$state; message=$message; port=$env:PORT } | ConvertTo-Json | Set-Content -LiteralPath $statusFile -Encoding UTF8
}
function Plain([Security.SecureString]$secure) {
    $ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
    try { [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr) }
    finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr) }
}
function Read-OpenApi([string]$url) {
    $client = New-Object Net.WebClient
    $client.Encoding = [Text.Encoding]::UTF8
    try { $client.DownloadString($url) | ConvertFrom-Json }
    finally { $client.Dispose() }
}
try {
    $env:DEBUG = 'false'
    $env:MAVEN_OPTS = '-Djavax.net.ssl.trustStoreType=Windows-ROOT -Djavax.net.ssl.trustStore=NONE'
    if (Test-Path -LiteralPath (Join-Path $projectRoot '.env')) { . (Join-Path $PSScriptRoot 'Import-Env.ps1') }
    if (Test-Path -LiteralPath $credentialFile) {
        $saved = Import-Clixml -LiteralPath $credentialFile
        $env:DB_URL = $saved.Url
        $env:DB_USER = $saved.User
        $env:DB_PASSWORD = Plain $saved.Password
        $env:JWT_SECRET = Plain $saved.Jwt
        $env:PORT = [string]$saved.Port
    }
    if (!$env:DB_URL) { $env:DB_URL = 'jdbc:postgresql://localhost:5432/hotel' }
    if (!$env:PORT) { $env:PORT = '8081' }
    if (!$env:DB_USER) {
        $chosenUser = Read-Host 'Utilisateur PostgreSQL local [postgres]'
        $env:DB_USER = if ($chosenUser) { $chosenUser } else { 'postgres' }
    }
    $env:DB_USER = $env:DB_USER.Trim()
    if (!$env:DB_PASSWORD -or $env:DB_PASSWORD.StartsWith('REPLACE_')) {
        Status 'waiting-password' 'Saisissez le mot de passe PostgreSQL dans cette fenêtre PowerShell.'
        $securePassword = Read-Host "Mot de passe PostgreSQL pour $($env:DB_USER) (saisie masquée)" -AsSecureString
        $env:DB_PASSWORD = Plain $securePassword
    }
    if (!$env:JWT_SECRET -or $env:JWT_SECRET.StartsWith('REPLACE_')) {
        $randomBytes = New-Object byte[] 32
        $rng = [Security.Cryptography.RandomNumberGenerator]::Create()
        try { $rng.GetBytes($randomBytes) } finally { $rng.Dispose() }
        $env:JWT_SECRET = [Convert]::ToBase64String($randomBytes)
    }
    if ($env:DB_URL -notmatch '^jdbc:postgresql://(localhost|127\.0\.0\.1):(\d+)/([A-Za-z_][A-Za-z0-9_]*)$') { throw 'Ce lanceur local attend une URL jdbc:postgresql://localhost:port/base.' }
    $dbHost = $Matches[1]; $dbPort = $Matches[2]; $dbName = $Matches[3]
    $psql = 'C:\Program Files\PostgreSQL\16\bin\psql.exe'
    if (!(Test-Path -LiteralPath $psql)) { $psql = (Get-Command psql.exe -ErrorAction Stop).Source }
    $env:PGPASSWORD = $env:DB_PASSWORD
    Status 'checking-database' 'Vérification PostgreSQL et création de la base seulement si absente.'
    $ErrorActionPreference = 'Continue'
    $databaseExists = & $psql -X -w -h $dbHost -p $dbPort -U $env:DB_USER -d postgres -Atc "SELECT 1 FROM pg_database WHERE datname='$dbName';" 2> (Join-Path $localDir 'postgres-check.log')
    $databaseCheckCode = $LASTEXITCODE
    $ErrorActionPreference = 'Stop'
    if ($databaseCheckCode -ne 0) {
        Remove-Item -LiteralPath $credentialFile -Force -ErrorAction SilentlyContinue
        throw 'Accès PostgreSQL refusé. Vérifiez le compte et son mot de passe ; détails dans .local/postgres-check.log.'
    }
    if ($databaseExists -notcontains '1') {
        & $psql -X -w -h $dbHost -p $dbPort -U $env:DB_USER -d postgres -v ON_ERROR_STOP=1 -c "CREATE DATABASE $dbName;" *> (Join-Path $localDir 'postgres-create.log')
        if ($LASTEXITCODE -ne 0) { throw 'Création de la base refusée. Le compte doit avoir le droit CREATEDB.' }
    }
    $env:PGPASSWORD = $null
    [PSCustomObject]@{
        Url=$env:DB_URL; User=$env:DB_USER; Port=[int]$env:PORT
        Password=(ConvertTo-SecureString $env:DB_PASSWORD -AsPlainText -Force)
        Jwt=(ConvertTo-SecureString $env:JWT_SECRET -AsPlainText -Force)
    } | Export-Clixml -LiteralPath $credentialFile
    $maven = if (Test-Path -LiteralPath (Join-Path $projectRoot 'mvnw.cmd')) { Join-Path $projectRoot 'mvnw.cmd' } else { (Get-Command mvn.cmd -ErrorAction Stop).Source }
    if ($Foreground) {
        Status 'starting' 'Spring Boot démarre dans ce terminal.'
        & $maven '-Dmaven.repo.local=.local/m2' spring-boot:run
        exit $LASTEXITCODE
    }
    $jar = Join-Path $projectRoot 'target\hotel-reservation-1.0.0.jar'
    if (!(Test-Path -LiteralPath $jar)) { throw "JAR absent. Exécutez d’abord mvn clean verify." }
    $java = (Get-Command java.exe -ErrorAction Stop).Source
    $backendProcess = Start-Process -FilePath $java -ArgumentList @('-jar', ('"' + $jar + '"')) -WorkingDirectory $projectRoot -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $localDir 'backend.log') -RedirectStandardError (Join-Path $localDir 'backend-error.log')
    $backendProcess.Id | Set-Content -LiteralPath (Join-Path $localDir 'backend.pid')
    Status 'starting' ('Spring Boot lancé en arrière-plan, PID ' + $backendProcess.Id)
    for ($attempt=0; $attempt -lt 90; $attempt++) {
        Start-Sleep -Seconds 1
        $backendProcess.Refresh()
        if ($backendProcess.HasExited) { throw 'Spring Boot a quitté. Consultez .local/backend.log et .local/backend-error.log.' }
        try {
            $spec = Read-OpenApi "http://localhost:$($env:PORT)/v3/api-docs"
            if ($spec.info.title -eq "Palais d’Ambre") {
                Status 'running' "Palais d’Ambre est démarré et OpenAPI répond."
                Write-Host "Swagger : http://localhost:$($env:PORT)/swagger-ui/index.html"
                exit 0
            }
        } catch { }
    }
    throw 'Démarrage trop long. Consultez .local/backend.log.'
} catch {
    Status 'error' $_.Exception.Message
    Write-Host $_.Exception.Message -ForegroundColor Red
    exit 1
} finally {
    $env:PGPASSWORD = $null
    $env:DB_PASSWORD = $null
    $env:JWT_SECRET = $null
}
