# Rapport de livraison — 15 novembre 2026

## Résultat

Backend développé directement dans le dossier initialement vide. Aucun fichier utilisateur préexistant n'a été remplacé ni supprimé. Java 21 / Spring Boot 3.5.7, architecture à trois couches, PostgreSQL et migrations Flyway. Le JAR exécutable est `target/hotel-reservation-1.0.0.jar`.

Fonctionnalités réalisées :

- Authentification email/mot de passe BCrypt, JWT signé HS256, contrôle du compte et du rôle, expiration, audience et émetteur, révocation persistée au logout, profil et initialisation sécurisée des deux comptes.
- CRUD clients avec normalisation et unicité des emails, recherche multi-champs, pagination, tri et suppression protégeant l'historique.
- CRUD chambres avec unicité du numéro, prix positif, filtres et état d'occupation calculé ; maintenance historisée.
- Disponibilités par période, maintenance et date de mise en service, séjours consécutifs et libération après annulation.
- Réservations : création, recherche, filtres, consultation, modification, annulation, refus explicite, tarif figé et calcul automatique du montant.
- Prévention des doubles réservations par transactions, verrouillage des chambres et contrainte d'exclusion PostgreSQL GiST.
- KPI, taux d'occupation en chambres-nuits, capacité corrigée des maintenances, séries journalières, répartition par type et statut, volumes d'arrivées et rapports mensuels.
- Événements métier avec listeners après commit ; absence de réaction après rollback vérifiée.
- DTO, validation, erreurs JSON, CORS explicite, Swagger avec authentification Bearer, documentation et collection Postman de 28 requêtes.

Les endpoints et leurs paramètres sont recensés dans la table du README et dans `/v3/api-docs`. Les routes couvrent `/api/auth`, `/api/clients`, `/api/chambres`, `/api/reservations`, `/api/statistiques` et `/api/rapports`.

## Vérifications exécutées

Commande réelle (le magasin de certificats Windows est nécessaire sur ce poste) :

```powershell
$env:DEBUG='false'
$env:MAVEN_OPTS='-Djavax.net.ssl.trustStoreType=Windows-ROOT -Djavax.net.ssl.trustStore=NONE'
mvn -B -ntp '-Dmaven.repo.local=.local/m2' clean verify
```

Résultat final à 21:51:58, fuseau Africa/Lagos : **BUILD SUCCESS**, durée 1 min 21 s. **22 tests exécutés, 0 échec, 0 erreur, 0 ignoré**.

| Suite | Tests | Résultat |
|---|---:|---|
| AccountBootstrapTest | 3 | Réussis |
| BusinessRulesTest | 4 | Réussis |
| HotelApiTest | 15 | Réussis |

Les tests d'intégration ont utilisé un PostgreSQL 14.15 temporaire réel, démarré sans Docker. La migration V1 a été appliquée, puis le schéma a été validé par Hibernate. Tomcat a démarré sur un port aléatoire ; un appel HTTP réel authentifié a réussi, en complément des tests MockMvc.

Vérifications couvertes : identifiants corrects et incorrects, compte inconnu, JWT invalide/expiré/mauvaise audience/révoqué, permissions des deux rôles, CRUD et recherches, emails et numéros dupliqués, prix et dates invalides, ressources absentes, historique protégé, disponibilité/maintenance/annulation, périodes consécutives, modification sans conflit avec soi-même et refus de conflit avec un autre séjour, montants et taux d'occupation, rapports, Swagger et CORS.

Le test simultané a lancé deux requêtes concurrentes pour une même chambre et une même période : **201 et 409**, une seule réservation confirmée en base. Une insertion SQL directe chevauchante a aussi été rejetée par la contrainte PostgreSQL. Le test transactionnel des événements vérifie que le listener s'exécute après commit et ne s'exécute pas après rollback.

La collection Postman a été validée comme JSON (28 requêtes) ; elle n'a pas été exécutée depuis l'application Postman. Les opérations correspondantes sont exercées par les tests automatisés. La revue des sources principales n'a trouvé ni TODO ni secret applicatif en clair ; les valeurs sensibles de configuration proviennent de l'environnement. Les mots de passe de la base de tests sont exclusivement des données de test.

Preuves locales : `.local/verify-final.log`, rapports texte et XML dans `target/surefire-reports/` (ces fichiers de construction sont ignorés par Git).

## Lancement et comptes

Suivre les étapes du README : copier `.env.example` vers `.env`, renseigner les secrets PostgreSQL et JWT, renseigner deux comptes distincts et activer temporairement BOOTSTRAP_ENABLED, charger les variables puis démarrer PostgreSQL.

```powershell
. .\scripts\Import-Env.ps1
docker compose up -d db
mvn spring-boot:run
```

Avec un PostgreSQL installé, omettre Docker et configurer DB_URL. Sur ce poste, ajouter l'option de certificats Windows et `'-Dmaven.repo.local=.local/m2'` comme expliqué dans le README. Swagger est accessible à `http://localhost:8080/swagger-ui/index.html`.

Aucun compte de démonstration ni secret de production n'a été créé. Le démarrage a été vérifié dans l'environnement d'intégration ; le service applicatif permanent nécessite vos paramètres PostgreSQL et vos secrets. Docker était arrêté au début de l'intervention et n'a pas été démarré.

## Limites et décisions documentées

- Aucun frontend Angular n'était présent : le contrat REST est fourni et testé, mais l'intégration à ses écrans reste à effectuer.
- Le jour hôtelier utilise UTC, via un Clock injectable. Les bornes de fin sont exclusives et les périodes limitées à 3660 jours.
- La maintenance conserve des périodes datées. Le type des chambres et les statuts/dates des réservations restent modifiables : les rapports ne constituent pas un journal comptable immuable.
- Les événements Spring sont locaux au processus, sans mécanisme de livraison durable externe.
- Les calculs statistiques chargent les données de la période en mémoire ; une optimisation par agrégations SQL serait adaptée à un volume très important.
- Les JWT révoqués expirés peuvent être purgés par l'exploitation. Aucun compte utilisateur supplémentaire n'est administrable par l'API, conformément au périmètre des deux comptes initiaux.

## Inventaire des fichiers livrés

Tous les fichiers ci-dessous ont été créés pour cette livraison. Les sources Java ont été uniformisées avec google-java-format. Les caches et artefacts de compilation ne font pas partie de cet inventaire.

```text
.env.example
.gitignore
compose.yaml
IMPLEMENTATION.md
pom.xml
postman/Hotel.postman_collection.json
RAPPORT_FINAL.md
README.md
scripts/generate-postman.cjs
scripts/Import-Env.ps1
src/main/java/com/hotelreservation/config/AccountBootstrap.java
src/main/java/com/hotelreservation/config/ApiConfig.java
src/main/java/com/hotelreservation/config/SecurityConfig.java
src/main/java/com/hotelreservation/controller/AuthController.java
src/main/java/com/hotelreservation/controller/ChambreController.java
src/main/java/com/hotelreservation/controller/ClientController.java
src/main/java/com/hotelreservation/controller/RapportController.java
src/main/java/com/hotelreservation/controller/ReservationController.java
src/main/java/com/hotelreservation/controller/StatisticsController.java
src/main/java/com/hotelreservation/dto/request/ChambreRequest.java
src/main/java/com/hotelreservation/dto/request/ClientRequest.java
src/main/java/com/hotelreservation/dto/request/LoginRequest.java
src/main/java/com/hotelreservation/dto/request/ReservationRequest.java
src/main/java/com/hotelreservation/dto/response/ApiError.java
src/main/java/com/hotelreservation/dto/response/AuthResponse.java
src/main/java/com/hotelreservation/dto/response/ChambreResponse.java
src/main/java/com/hotelreservation/dto/response/ClientResponse.java
src/main/java/com/hotelreservation/dto/response/KpiResponse.java
src/main/java/com/hotelreservation/dto/response/OccupationResponse.java
src/main/java/com/hotelreservation/dto/response/PageResponse.java
src/main/java/com/hotelreservation/dto/response/RapportResponse.java
src/main/java/com/hotelreservation/dto/response/ReservationResponse.java
src/main/java/com/hotelreservation/dto/response/UserResponse.java
src/main/java/com/hotelreservation/entity/BaseEntity.java
src/main/java/com/hotelreservation/entity/Chambre.java
src/main/java/com/hotelreservation/entity/Client.java
src/main/java/com/hotelreservation/entity/Maintenance.java
src/main/java/com/hotelreservation/entity/Reservation.java
src/main/java/com/hotelreservation/entity/TokenRevoque.java
src/main/java/com/hotelreservation/entity/Utilisateur.java
src/main/java/com/hotelreservation/enums/EtatChambre.java
src/main/java/com/hotelreservation/enums/Role.java
src/main/java/com/hotelreservation/enums/StatutReservation.java
src/main/java/com/hotelreservation/enums/TypeChambre.java
src/main/java/com/hotelreservation/event/ReservationCancelledEvent.java
src/main/java/com/hotelreservation/event/ReservationCreatedEvent.java
src/main/java/com/hotelreservation/event/ReservationEventListener.java
src/main/java/com/hotelreservation/event/ReservationUpdatedEvent.java
src/main/java/com/hotelreservation/exception/BusinessException.java
src/main/java/com/hotelreservation/exception/GlobalExceptionHandler.java
src/main/java/com/hotelreservation/HotelReservationApplication.java
src/main/java/com/hotelreservation/mapper/HotelMapper.java
src/main/java/com/hotelreservation/repository/ChambreRepository.java
src/main/java/com/hotelreservation/repository/ClientRepository.java
src/main/java/com/hotelreservation/repository/MaintenanceRepository.java
src/main/java/com/hotelreservation/repository/ReservationRepository.java
src/main/java/com/hotelreservation/repository/TokenRepository.java
src/main/java/com/hotelreservation/repository/UtilisateurRepository.java
src/main/java/com/hotelreservation/security/JsonSecurityErrors.java
src/main/java/com/hotelreservation/service/AuthService.java
src/main/java/com/hotelreservation/service/ChambreService.java
src/main/java/com/hotelreservation/service/ClientService.java
src/main/java/com/hotelreservation/service/RapportService.java
src/main/java/com/hotelreservation/service/ReservationService.java
src/main/java/com/hotelreservation/service/StatisticsService.java
src/main/java/com/hotelreservation/validation/Periode.java
src/main/resources/application.yml
src/main/resources/db/migration/V1__schema.sql
src/test/java/com/hotelreservation/AccountBootstrapTest.java
src/test/java/com/hotelreservation/BusinessRulesTest.java
src/test/java/com/hotelreservation/HotelApiTest.java
```
