# Palais d’Ambre — Gestion des réservations hôtelières

Le frontend React connecté est livré dans [`frontend/`](frontend/README.md). Il démarre avec `npm install` puis `npm run dev` depuis ce dossier, sur http://localhost:4200, après configuration et démarrage du backend ci-dessous.

Un [jeu de démonstration réexécutable](DONNEES_DEMONSTRATION.md) est disponible via `scripts/Seed-Demo.ps1` : 10 clients fictifs, 12 chambres et 18 réservations d'octobre/novembre 2026, créées via les services métier.

## Démarrage Windows sur ce PC

PostgreSQL 16 est installé comme service `postgresql-x64-16`, sur le port 5432. Le port 8080 étant occupé par Oracle, le lanceur utilise **8081**. Les packages Java, tables et routes /api sont conservés.

Depuis PowerShell :

```powershell
Set-Location -LiteralPath 'C:\Users\PC\Desktop\projet asala'
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\Start-Backend.ps1
```

Le lanceur démarre le JAR vérifié en arrière-plan et laisse le backend tourner. Pour exécuter Maven dans le terminal, utiliser la même commande avec `-Foreground`. Le projet ne contient pas de Maven Wrapper ; le Maven installé est utilisé. Java 21 est requis.

Les accès saisis dans la fenêtre locale sont chiffrés par Windows (DPAPI, utilisateur courant) dans `.local/backend.local.clixml`, ignoré par Git. Aucun mot de passe n'est passé dans les arguments de processus. La base `hotel` n'est créée que si elle est absente ; Flyway applique les migrations sans remise à zéro. Aucun compte PostgreSQL existant ni mot de passe existant n'est modifié.

Pour saisir de nouveaux accès localement, sans les afficher dans le chat :

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\Save-Local-Backend-Config.ps1
```

Les secrets ne sont réutilisables que par le même utilisateur Windows sur cette machine. Les fichiers `.env` existants restent pris en charge ; les paramètres locaux chiffrés ont priorité pour ce lanceur. Journaux : `.local/backend.log`, `.local/backend-error.log`. État du lancement : `.local/backend-launch-status.json` ; PID : `.local/backend.pid`.

Swagger : http://localhost:8081/swagger-ui/index.html ; OpenAPI : http://localhost:8081/v3/api-docs.

API REST Java 21, Spring Boot 3.5.7, Maven, PostgreSQL, JPA, Flyway, Spring Security JWT et OpenAPI. Architecture Controller → Service → Repository ; les entités JPA ne sont jamais retournées par l'API.

## Installation

Prérequis : JDK 21, Maven 3.6.3+, PostgreSQL 14+ (ou Docker). Les tests démarrent un vrai PostgreSQL temporaire via Zonky, sans Docker et sans accéder à votre base applicative.

Dans PowerShell, à la racine :

```powershell
Copy-Item .env.example .env
# Modifier .env : DB_PASSWORD, JWT_SECRET et, pour la première initialisation,
# BOOTSTRAP_ENABLED=true, les deux emails et mots de passe uniques.
# Génération de JWT_SECRET :
[Convert]::ToBase64String([System.Security.Cryptography.RandomNumberGenerator]::GetBytes(32))
. .\scripts\Import-Env.ps1
docker compose up -d db
mvn spring-boot:run
```

Avec PostgreSQL installé, créer une base `hotel` et un utilisateur ayant les droits de migration ; configurer DB_URL, DB_USER et DB_PASSWORD, puis omettre la commande Docker. La migration active `btree_gist` : le compte de migration doit pouvoir installer cette extension. Hibernate valide le schéma, sans le modifier.

Spring Boot ne charge pas `.env` automatiquement : charger les variables dans le terminal avant Maven. Sous Linux/macOS : `set -a; . ./.env; set +a` (valeurs compatibles shell). Le port est configurable via PORT, défaut 8080. Les secrets sont obligatoires, sans valeur de production par défaut.

Après la première initialisation réussie, définir `BOOTSTRAP_ENABLED=false` et retirer les mots de passe d'initialisation de l'environnement. L'initialisation ne réinitialise jamais le mot de passe d'un compte existant. Minimum 12 caractères et maximum 72 octets UTF-8. Aucun compte de démonstration n'est créé dans la base applicative. Les identifiants de la suite de tests sont réservés à sa base éphémère.

Sur ce poste, Java nécessite le magasin de certificats Windows pour Maven. Si une erreur PKIX apparaît :

```powershell
$env:MAVEN_OPTS='-Djavax.net.ssl.trustStoreType=Windows-ROOT -Djavax.net.ssl.trustStore=NONE'
mvn '-Dmaven.repo.local=.local/m2' clean verify
mvn '-Dmaven.repo.local=.local/m2' spring-boot:run
```

Le dépôt Maven local `.local/m2` est ignoré par Git. Le contrôle TLS reste actif.

## Authentification et rôles

Pour initialiser les comptes locaux de Palais d’Ambre avec le mécanisme existant, utiliser la saisie masquée :

```powershell
& "$env:WINDIR\System32\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -ExecutionPolicy Bypass -File .\scripts\Initialize-Accounts.ps1
```

Les emails utilisés sont `direction@palais-ambre.local` et `reception@palais-ambre.local`. Le script transmet les mots de passe via les variables BOOTSTRAP_* uniquement pendant l'initialisation, vérifie les deux logins et les lectures protégées, puis redémarre avec le bootstrap désactivé. Les comptes existants ne sont pas réinitialisés. Voir [les commandes détaillées](COMPTES_PALAIS_AMBRE.md).

`POST /api/auth/login` : `{"email":"votre@email.fr","password":"votre mot de passe"}`.
Retour : `accessToken`, `tokenType`, `expiresAt`, `utilisateur` (id, email, rôle). Transmettre `Authorization: Bearer <accessToken>`.

Les mots de passe sont hachés BCrypt (coût 12). Les JWT HS256 vérifient signature, expiration, émetteur, audience, compte, rôle et révocation persistante. JWT_TTL vaut PT1H par défaut (maximum 24 h). La déconnexion révoque le jeton courant jusqu'à son expiration ; React doit aussi effacer sa copie. Tous les appels sont stateless. Les entrées expirées de `tokens_revoques` peuvent être purgées par exploitation avec `DELETE FROM tokens_revoques WHERE expires_at < now()`.

RECEPTIONNISTE : clients, chambres, disponibilités, réservations. DIRECTION : statistiques et rapports. Les deux rôles accèdent à leur profil et à la déconnexion. Les permissions sont appliquées avec `@PreAuthorize`.

## Endpoints

| Méthode | Route | Paramètres / usage |
|---|---|---|
| POST | `/api/auth/login` | email, password |
| GET | `/api/auth/me` | profil courant |
| POST | `/api/auth/logout` | révoquer le jeton courant (204) |
| GET | `/api/clients` | keyword, page, size, sort |
| GET | `/api/clients/recherche` | keyword obligatoire |
| GET / PUT / DELETE | `/api/clients/{id}` | consulter, modifier, supprimer sans historique |
| POST | `/api/clients` | nom, prenom, telephone, email |
| GET | `/api/chambres` | numero exact, type, etat calculé, pagination |
| GET | `/api/chambres/disponibles` | dateArrivee, dateDepart, pagination |
| GET / PUT / DELETE | `/api/chambres/{id}` | consulter, modifier, supprimer sans historique |
| POST | `/api/chambres` | numero, type, prix, etat |
| GET | `/api/reservations` | clientId, chambreId, statut, dateDebut, dateFin, keyword, pagination |
| GET / PUT | `/api/reservations/{id}` | consulter / modifier |
| POST | `/api/reservations` | clientId, chambreId, dateArrivee, dateDepart, statut facultatif |
| PATCH | `/api/reservations/{id}/annulation` | annulation idempotente |
| GET | `/api/statistiques/kpi` | date facultative, aujourd'hui par défaut |
| GET | `/api/statistiques/occupation` | dateDebut, dateFin ; aujourd'hui par défaut |
| GET | `/api/statistiques/graphiques` | mêmes paramètres et séries que l'occupation |
| GET | `/api/rapports/occupation` | dateDebut, dateFin ; mois courant par défaut |

Créations : 201 ; lecture/modification : 200 ; suppression/déconnexion : 204. Erreurs : 400, 401, 403, 404, 409, 500 avec `timestamp`, `status`, `error`, `message`, `path`.

Les listes ont une enveloppe stable `content`, `page`, `size`, `totalElements`, `totalPages`. `page` commence à 0, `size` par défaut 20 et maximum 100. `sort=nom,asc` ; les propriétés de tri sont les noms internes (id, nom, numero, dateArrivee…). Les recherches textuelles sont insensibles à la casse. Les dates sont ISO `YYYY-MM-DD`, les montants sont des nombres décimaux. Toutes les bornes de fin sont exclusives. Les deux paramètres de période sont requis ensemble sur la recherche de réservations.

Exemple de réservation :

```json
{"clientId":1,"chambreId":1,"dateArrivee":"2027-01-10","dateDepart":"2027-01-13"}
```

## Règles métier

- Types SIMPLE, DOUBLE, SUITE. Prix strictement positif avec deux décimales maximum.
- DISPONIBLE et MAINTENANCE sont modifiables ; OCCUPEE est calculé pour aujourd'hui. Pour une recherche future, l'état retourné est DISPONIBLE sur la période recherchée.
- Une chambre n'est réservable qu'à partir de sa date de mise en service (jour de sa création).
- Seules les réservations CONFIRMEE bloquent une chambre. REFUSEE garde une trace ; ANNULEE s'obtient par la route d'annulation. Une réservation annulée est conservée et ne peut être réactivée.
- Tarif figé par nuit ; changement de chambre = nouveau tarif ; modification de dates = même tarif. Montant = tarif × nuits.
- Les séjours consécutifs sont autorisés. Création et modification prennent un verrou PostgreSQL `FOR UPDATE` sur la chambre. La contrainte SQL GiST exclut en plus tout chevauchement confirmé, même pour une écriture directe concurrente. Les changements entre chambres verrouillent les chambres dans l'ordre des identifiants.
- La maintenance commence aujourd'hui et sa sortie prend effet aujourd'hui. Le passage en maintenance est refusé si une réservation confirmée actuelle ou future existe. Son historique ne peut être supprimé via l'API.
- Les événements Spring sont publiés dans la transaction ; les listeners `AFTER_COMMIT` journalisent uniquement après validation effective. Ce mécanisme est local au processus et ne constitue pas une file de messages durable.

## Statistiques et rapports

Le taux = chambres-nuits occupées / chambres-nuits réservables × 100, arrondi à deux décimales. Dénominateur nul → 0 %. La capacité tient compte de la mise en service et des périodes historiques de maintenance. Le nombre de nuits d'un séjour est limité à l'intersection avec la période interrogée. Les calculs utilisent une transaction PostgreSQL REPEATABLE READ.

`occupation` contient les totaux, `evolution` journalière (occupées, disponibles, maintenance, capacité, taux), `occupationParType`, `reservationsParStatut` et `reservationsParPeriode` (nombre d'arrivées par jour, tous statuts). Les compteurs par statut comptent les séjours intersectant la période, une fois par réservation. Les KPI clients/réservations sont globaux, l'occupation est celle du jour demandé. Le rapport regroupe le calcul global, les jours et des périodes mensuelles tronquées aux bornes demandées. Pour un rapport journalier, passer une période d'une nuit. Maximum : 3660 jours par requête.

L'historique de maintenance est conservé ; le type de chambre est celui actuellement configuré, et les modifications de dates/statuts des réservations mettent à jour les rapports. Il ne s'agit pas d'un registre d'audit comptable immuable. Les calculs chargent les données de la période en mémoire ; pour un très gros hôtel, des agrégations SQL seront préférables.

## Swagger, Postman et React

Swagger : http://localhost:8081/swagger-ui/index.html ; spécification : `/v3/api-docs`. Utiliser **Authorize** avec le JWT. La collection `postman/Hotel.postman_collection.json` couvre tous les endpoints et mémorise les identifiants créés et les jetons. Renseigner les variables d'email/mot de passe avant les connexions ; elles sont vides dans le fichier distribué.

CORS autorise seulement `http://localhost:4200` par défaut. En production, fournir CORS_ORIGINS avec la liste séparée par des virgules des origines HTTPS explicites ; `*` est rejeté. Servir l'API derrière HTTPS. React utilise les DTO et la pagination décrits ci-dessus. Le frontend connecté est disponible dans frontend/.

## Tests et livrables

```powershell
mvn clean verify
java -jar target/hotel-reservation-1.0.0.jar
```

JUnit 5 / Mockito : règles de dates, doublons et calculs. Spring Boot Test / MockMvc et PostgreSQL réel temporaire : migrations, authentification, révocation, rôles, CRUD, recherche, validation, conflits, annulation, disponibilité, séjours consécutifs, concurrence simultanée, protection SQL directe, KPI, rapports, Swagger et CORS. Aucun test d'intégration n'est ignoré automatiquement si PostgreSQL échoue.

Structure : `config`, `controller`, `service`, `repository`, `entity`, `dto/request`, `dto/response`, `mapper`, `security`, `exception`, `enums`, `event`, `validation`. Migration dans `src/main/resources/db/migration`. Audit et décisions dans `IMPLEMENTATION.md`. Résultats effectifs et inventaire dans `RAPPORT_FINAL.md`.
