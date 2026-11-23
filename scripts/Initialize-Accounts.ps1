param(
    [string]$DirectionEmail = 'direction@palais-ambre.local',
    [string]$ReceptionEmail = 'reception@palais-ambre.local'
)
$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path $PSScriptRoot -Parent
Set-Location -LiteralPath $projectRoot
$reportPath = Join-Path $projectRoot '.local\accounts-verification.json'
function Read-Secret([string]$label) {
    $secure = Read-Host $label -AsSecureString
    $pointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
    try { [Runtime.InteropServices.Marshal]::PtrToStringBSTR($pointer) }
    finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($pointer) }
}
function Restart-ProjectBackend {
    $pidPath = Join-Path $projectRoot '.local\backend.pid'
    if (Test-Path -LiteralPath $pidPath) {
        $backendId = [int](Get-Content -LiteralPath $pidPath)
        $process = Get-CimInstance Win32_Process -Filter "ProcessId=$backendId"
        if ($process) {
            if ($process.Name -ne 'java.exe' -or $process.CommandLine -notlike '*hotel-reservation-1.0.0.jar*') { throw 'Le PID ne correspond pas au backend de ce projet.' }
            Stop-Process -Id $backendId
            Start-Sleep -Seconds 2
        }
    }
    & "$env:WINDIR\System32\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -ExecutionPolicy Bypass -File (Join-Path $PSScriptRoot 'Start-Backend.ps1')
    if ($LASTEXITCODE -ne 0) { throw 'Le lancement a échoué. Consultez .local/backend.log.' }
}
function Verify-Account([string]$email, [string]$password, [string]$role, [string]$route) {
    $payload = @{email=$email; password=$password} | ConvertTo-Json -Compress
    $session = Invoke-RestMethod -Method Post -Uri "$script:baseUrl/api/auth/login" -ContentType 'application/json; charset=utf-8' -Body ([Text.Encoding]::UTF8.GetBytes($payload))
    $headers = @{Authorization='Bearer ' + $session.accessToken}
    $profile = Invoke-RestMethod -Uri "$script:baseUrl/api/auth/me" -Headers $headers
    if ($profile.role -ne $role) { throw 'Le rôle renvoyé ne correspond pas au rôle attendu.' }
    $null = Invoke-RestMethod -Uri "$script:baseUrl$route" -Headers $headers
    $null = Invoke-RestMethod -Method Post -Uri "$script:baseUrl/api/auth/logout" -Headers $headers
    [PSCustomObject]@{email=$email; role=$role; loginHttp=200; profileHttp=200; protectedRoute=$route; protectedHttp=200}
}
try {
    @{state='waiting-passwords';message='Saisissez les deux mots de passe applicatifs dans la fenêtre locale.'} | ConvertTo-Json | Set-Content -LiteralPath $reportPath -Encoding UTF8
    Write-Host 'Initialisation des comptes applicatifs Palais d Ambre. Ne saisissez PAS le mot de passe PostgreSQL ici.'
    Write-Host "Direction : $DirectionEmail"
    Write-Host "Réception : $ReceptionEmail"
    if (!$env:BOOTSTRAP_DIRECTION_PASSWORD) { $env:BOOTSTRAP_DIRECTION_PASSWORD = Read-Secret 'Nouveau mot de passe DIRECTION (12 caractères minimum)' }
    if (!$env:BOOTSTRAP_RECEPTION_PASSWORD) { $env:BOOTSTRAP_RECEPTION_PASSWORD = Read-Secret 'Nouveau mot de passe RECEPTIONNISTE (distinct, 12 caractères minimum)' }
    foreach ($secret in @($env:BOOTSTRAP_DIRECTION_PASSWORD,$env:BOOTSTRAP_RECEPTION_PASSWORD)) {
        if ($secret.Length -lt 12 -or [Text.Encoding]::UTF8.GetByteCount($secret) -gt 72 -or $secret.StartsWith('REPLACE_')) { throw 'Chaque mot de passe doit avoir au moins 12 caractères et au plus 72 octets UTF-8.' }
    }
    if ($env:BOOTSTRAP_DIRECTION_PASSWORD -eq $env:BOOTSTRAP_RECEPTION_PASSWORD) { throw 'Les deux mots de passe doivent être différents.' }
    $env:BOOTSTRAP_DIRECTION_EMAIL = $DirectionEmail
    $env:BOOTSTRAP_RECEPTION_EMAIL = $ReceptionEmail
    $env:BOOTSTRAP_ENABLED = 'true'
    @{state='initializing';message='Initialisation par AccountBootstrap existant.'} | ConvertTo-Json | Set-Content -LiteralPath $reportPath -Encoding UTF8
    Restart-ProjectBackend
    $settings = Import-Clixml -LiteralPath (Join-Path $projectRoot '.local\backend.local.clixml')
    $script:baseUrl = 'http://localhost:' + $settings.Port
    $firstCheck = @(
        Verify-Account $DirectionEmail $env:BOOTSTRAP_DIRECTION_PASSWORD 'DIRECTION' '/api/statistiques/kpi'
        Verify-Account $ReceptionEmail $env:BOOTSTRAP_RECEPTION_PASSWORD 'RECEPTIONNISTE' '/api/clients?size=1'
    )
    # Restart without bootstrap: the running process no longer inherits initialization passwords.
    $directionPassword = $env:BOOTSTRAP_DIRECTION_PASSWORD
    $receptionPassword = $env:BOOTSTRAP_RECEPTION_PASSWORD
    $env:BOOTSTRAP_DIRECTION_PASSWORD = $null
    $env:BOOTSTRAP_RECEPTION_PASSWORD = $null
    $env:BOOTSTRAP_ENABLED = 'false'
    Restart-ProjectBackend
    $verified = @(
        Verify-Account $DirectionEmail $directionPassword 'DIRECTION' '/api/statistiques/kpi'
        Verify-Account $ReceptionEmail $receptionPassword 'RECEPTIONNISTE' '/api/clients?size=1'
    )
    @{state='verified';port=$settings.Port;bootstrapDisabled=$true;accounts=$verified} | ConvertTo-Json -Depth 5 | Set-Content -LiteralPath $reportPath -Encoding UTF8
    Write-Host 'Les deux connexions et routes protégées sont vérifiées. Backend actif, initialisation désactivée.' -ForegroundColor Green
} catch {
    $safeMessage = $_.Exception.Message
    foreach ($sensitive in @($env:BOOTSTRAP_DIRECTION_PASSWORD,$env:BOOTSTRAP_RECEPTION_PASSWORD,$directionPassword,$receptionPassword)) {
        if ($sensitive) { $safeMessage = $safeMessage.Replace($sensitive,'[MASQUE]') }
    }
    ('Ligne ' + $_.InvocationInfo.ScriptLineNumber + ': ' + $safeMessage) | Set-Content -LiteralPath (Join-Path $projectRoot '.local\accounts-initialization-error.log') -Encoding UTF8
    @{state='error';message='Initialisation ou vérification échouée. Consultez les journaux et la fenêtre locale.'} | ConvertTo-Json | Set-Content -LiteralPath $reportPath -Encoding UTF8
    Write-Host $safeMessage -ForegroundColor Red
    Write-Host 'Les comptes existants ne sont jamais réinitialisés. Détails : .local/accounts-initialization-error.log et .local/backend.log.' -ForegroundColor Red
    exit 1
} finally {
    $env:BOOTSTRAP_DIRECTION_PASSWORD=$null
    $env:BOOTSTRAP_RECEPTION_PASSWORD=$null
    $env:BOOTSTRAP_ENABLED='false'
    $directionPassword=$null
    $receptionPassword=$null
}
