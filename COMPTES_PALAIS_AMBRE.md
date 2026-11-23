# Initialisation des comptes Palais d’Ambre

Le mécanisme existant `AccountBootstrap` est activé par BOOTSTRAP_ENABLED=true au démarrage. Il recherche chaque email normalisé avant création, conserve le mot de passe des comptes existants et utilise le bean PasswordEncoder partagé avec AuthService (BCrypt, coût 12). Les comptes ne sont pas créés par du SQL avec des mots de passe en clair.

Emails retenus pour cette base locale :

- DIRECTION : `direction@palais-ambre.local`
- RECEPTIONNISTE : `reception@palais-ambre.local`

Ces adresses sont des identifiants locaux ; aucun email n'est envoyé.

## Commande recommandée sous Windows

```powershell
Set-Location -LiteralPath 'C:\Users\PC\Desktop\projet asala'
& "$env:WINDIR\System32\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -ExecutionPolicy Bypass -File .\scripts\Initialize-Accounts.ps1
```

Le script demande les mots de passe avec une saisie masquée et les transmet dans BOOTSTRAP_DIRECTION_PASSWORD et BOOTSTRAP_RECEPTION_PASSWORD. Chaque mot de passe doit comporter au moins 12 caractères, au plus 72 octets UTF-8, et être distinct de l'autre. Ne pas les transmettre dans le chat.

Il ne redémarre que le processus Java identifié comme le backend de ce projet. Le service PostgreSQL et le processus Oracle présent sur 8080 sont préservés. Il utilise les accès PostgreSQL déjà chiffrés dans `.local/backend.local.clixml`.

Après création, il teste pour chaque compte POST /api/auth/login, GET /api/auth/me et une lecture protégée (KPI pour la direction, clients pour la réception). Il déconnecte les jetons de vérification puis redémarre sans activation du bootstrap et sans ses mots de passe d'initialisation dans l'environnement du backend. Les deux connexions sont à nouveau testées après ce redémarrage.

## Saisie explicite dans les variables d’environnement

Si vous préférez définir les variables dans votre terminal avant d'appeler le script :

```powershell
function Read-LocalSecret([string]$Label) {
    $secure = Read-Host $Label -AsSecureString
    $pointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
    try { [Runtime.InteropServices.Marshal]::PtrToStringBSTR($pointer) }
    finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($pointer) }
}
$env:BOOTSTRAP_DIRECTION_PASSWORD = Read-LocalSecret 'Mot de passe DIRECTION'
$env:BOOTSTRAP_RECEPTION_PASSWORD = Read-LocalSecret 'Mot de passe RECEPTIONNISTE'
try { & .\scripts\Initialize-Accounts.ps1 }
finally {
    $env:BOOTSTRAP_DIRECTION_PASSWORD = $null
    $env:BOOTSTRAP_RECEPTION_PASSWORD = $null
}
```

Les mots de passe applicatifs sont uniquement gardés en mémoire pendant cette opération. Seuls leurs hashes BCrypt sont enregistrés par l'application dans PostgreSQL. Les jetons et les mots de passe ne figurent pas dans le rapport de vérification `.local/accounts-verification.json`. Ce dossier est ignoré par Git.

Relancer l'initialisation ne réinitialise pas les comptes existants. Il faut saisir leurs mots de passe actuels pour que la vérification des connexions réussisse ; ce script n'est pas un outil de réinitialisation de mot de passe.
