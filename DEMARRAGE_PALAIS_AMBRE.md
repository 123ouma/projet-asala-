# Palais d’Ambre — démarrage Windows

L'application affichée a été renommée « Palais d’Ambre » : titre d'onglet, connexion, logo, navigation/en-tête et pieds de page React, modales, rapports, export CSV, favicon, documentation et titre Swagger. Aucun frontend Angular n'est présent. Les packages Java, noms de tables, identifiants techniques JWT et routes /api restent inchangés.

## Installation locale détectée

- PC Windows local : `C:\Users\PC\Desktop\projet asala` (aucun environnement distant).
- Java 21.0.12.1 ; Maven installé, sans Maven Wrapper dans le projet.
- Service `postgresql-x64-16` démarré, PostgreSQL 16.16 sur localhost:5432.
- Base `hotel`, créée uniquement après vérification de son absence ; aucune donnée existante effacée.
- Migration Flyway V1 appliquée et validée avec succès ; schéma validé par Hibernate.
- Le port 8080 est occupé par Oracle (`TNSLSNR.EXE`) et a été préservé. Le backend utilise **8081**. Le frontend et son exemple de configuration API pointent désormais sur ce port.

## Relancer

Dans PowerShell, après arrêt du précédent processus Spring Boot :

```powershell
Set-Location -LiteralPath 'C:\Users\PC\Desktop\projet asala'
& "$env:WINDIR\System32\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -ExecutionPolicy Bypass -File .\scripts\Start-Backend.ps1
```

Cette commande lance le JAR en arrière-plan et le laisse fonctionner. Ajouter `-Foreground` pour utiliser `mvn spring-boot:run` dans le terminal avec la même configuration locale. Les données PostgreSQL persistent dans le service installé sur Windows.

Swagger : http://localhost:8081/swagger-ui/index.html

OpenAPI : http://localhost:8081/v3/api-docs

## Secrets

La saisie a lieu uniquement dans une fenêtre PowerShell locale avec Read-Host -AsSecureString. Les accès sont vérifiés avant enregistrement. `.local/backend.local.clixml` conserve le mot de passe et le secret JWT chiffrés avec Windows DPAPI pour l'utilisateur courant ; `.local/` est ignoré par Git. Aucun secret n'est affiché ici ni passé dans la commande de lancement.

Pour changer les accès :

```powershell
& "$env:WINDIR\System32\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -ExecutionPolicy Bypass -File .\scripts\Save-Local-Backend-Config.ps1
```

Les fichiers de configuration locale chiffrée ont priorité sur .env pour ce lanceur. Les identifiants ne doivent jamais être collés dans le chat.

## Vérifications

- `mvn clean verify` avec le dépôt Maven local et le magasin de certificats Windows : **BUILD SUCCESS, 22 tests, 0 échec, 0 erreur, 0 ignoré**.
- Frontend renommé : **npm run build réussi ; 9 tests unitaires réussis**.
- Swagger UI et OpenAPI vérifiés dans Chrome sur le backend local : **HTTP 200**, titre JSON exact `Palais d’Ambre`, 16 chemins documentés. Swagger a également été ouvert dans une fenêtre Chrome locale.
- Lecture PostgreSQL directe : migration 1 réussie ; tables utilisateurs/clients/chambres/réservations accessibles. Aucune donnée métier ni compte applicatif initial dans cette nouvelle base.
- Aucun compte applicatif de test configuré : connexion et route métier protégée non testées sur cette base ; aucune création de compte de démonstration n'a été imposée. Les scénarios d'authentification restent couverts par les tests Maven sur leur base éphémère.

Journaux : `.local/backend.log`, `.local/backend-error.log`, `.local/palais-maven-verify.log`. PID : `.local/backend.pid`. État du lanceur : `.local/backend-launch-status.json`. Capture de vérification : `.local/palais-swagger.png`.

Pour se connecter ensuite à l'interface métier, initialiser les comptes de réception et direction avec les variables BOOTSTRAP_* décrites dans le README ; ne pas confondre ces identifiants applicatifs avec le compte PostgreSQL.
