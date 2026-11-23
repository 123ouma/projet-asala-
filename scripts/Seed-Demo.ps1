$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path $PSScriptRoot -Parent
Set-Location -LiteralPath $projectRoot
$settings = Import-Clixml -LiteralPath (Join-Path $projectRoot '.local\backend.local.clixml')
function Plain([Security.SecureString]$value) {
    $pointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($value)
    try { [Runtime.InteropServices.Marshal]::PtrToStringBSTR($pointer) }
    finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($pointer) }
}
try {
    $env:DB_URL=$settings.Url; $env:DB_USER=$settings.User
    $env:DB_PASSWORD=Plain $settings.Password; $env:JWT_SECRET=Plain $settings.Jwt
    $env:BOOTSTRAP_ENABLED='false'; $env:DEBUG='false'
    $env:PGPASSWORD=$env:DB_PASSWORD
    $roles = & 'C:\Program Files\PostgreSQL\16\bin\psql.exe' -X -w -h localhost -p 5432 -U $settings.User -d hotel -Atc "SELECT count(DISTINCT role) FROM utilisateurs WHERE role IN ('DIRECTION','RECEPTIONNISTE');"
    if ($LASTEXITCODE -ne 0) { throw 'Lecture des comptes PostgreSQL impossible.' }
    $env:PGPASSWORD=$null
    if ([int]$roles -ne 2) {
        & "$env:WINDIR\System32\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -ExecutionPolicy Bypass -File (Join-Path $PSScriptRoot 'Initialize-Accounts.ps1')
        if ($LASTEXITCODE -ne 0) { throw 'Initialisation des comptes nécessaire avant le peuplement.' }
    }
    $env:MAVEN_OPTS='-Djavax.net.ssl.trustStoreType=Windows-ROOT -Djavax.net.ssl.trustStore=NONE'
    $maven = if(Test-Path .\mvnw.cmd){(Join-Path $projectRoot 'mvnw.cmd')}else{(Get-Command mvn.cmd).Source}
    & $maven -B -ntp '-Dmaven.repo.local=.local/m2' test-compile dependency:build-classpath '-Dmdep.outputFile=.local/demo-seed.classpath' *> (Join-Path $projectRoot '.local\demo-seed-build.log')
    if($LASTEXITCODE -ne 0){throw 'Compilation impossible. Consultez .local/demo-seed-build.log.'}
    $dependencies=(Get-Content -LiteralPath .local/demo-seed.classpath -Raw).Trim()
    $classpath=(Join-Path $projectRoot 'target\test-classes')+';'+(Join-Path $projectRoot 'target\classes')+';'+$dependencies
    & java.exe '-Dfile.encoding=UTF-8' -cp $classpath com.hotelreservation.DemoDataSeeder *> (Join-Path $projectRoot '.local\demo-seed.log')
    if($LASTEXITCODE -ne 0){throw 'Peuplement interrompu. Consultez .local/demo-seed.log.'}
    Write-Host 'Peuplement et second passage sans doublons vérifiés. Rapport : .local/demo-seed-report.json'
} finally {
    $env:PGPASSWORD=$null; $env:DB_PASSWORD=$null; $env:JWT_SECRET=$null
}
