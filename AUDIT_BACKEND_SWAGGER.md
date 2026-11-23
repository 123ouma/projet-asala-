# Examen du backend et de Swagger avant Axios

## Périmètre

Revue des controllers, DTO, services clients/chambres/réservations/statistiques, sécurité, configuration OpenAPI, exceptions et contraintes PostgreSQL. Aucun frontend, package.json ou service Axios n'est présent dans ce dossier. Le contrat ci-dessous décrit le backend existant ; les services Axios restent à créer dans le projet frontend choisi.

## Contrat à utiliser

URL locale prévue : `http://localhost:8080/api` (port configurable). Swagger UI : `/swagger-ui/index.html`. Spécification : `/v3/api-docs`. Le test Swagger exporte désormais le document réellement généré vers `target/openapi.json`.

| Module prévu | Opérations REST |
|---|---|
| authService | POST `/auth/login`, GET `/auth/me`, POST `/auth/logout` |
| clientService | GET/POST `/clients`, GET/PUT/DELETE `/clients/{id}`, GET `/clients/recherche` |
| chambreService | GET/POST `/chambres`, GET/PUT/DELETE `/chambres/{id}`, GET `/chambres/disponibles` |
| reservationService | GET/POST `/reservations`, GET/PUT `/reservations/{id}`, PATCH `/reservations/{id}/annulation` |
| statistiqueService | GET `/statistiques/kpi`, `/statistiques/occupation`, `/statistiques/graphiques` |
| rapportService | GET `/rapports/occupation` |

Les chemins ci-dessus supposent une baseURL terminée par `/api`. Ne pas doubler ce préfixe.

## Points d'intégration à traiter

1. **Requêtes et réponses différentes.** Une réponse de réservation contient `client` et `chambre` imbriqués. La création/modification attend `clientId`, `chambreId`, `dateArrivee`, `dateDepart`, `statut` facultatif. Les réponses contiennent aussi `idReservation`, `nombreNuits`, `prixNuit`, `montant` : ces propriétés ne doivent pas être renvoyées dans le corps d'écriture. Le backend rejette les champs inconnus. Même règle pour `idClient` et `idChambre`.

2. **État OCCUPEE en lecture seulement.** `EtatChambre` expose DISPONIBLE, OCCUPEE et MAINTENANCE dans le schéma partagé, mais `ChambreService.validateEtat` refuse OCCUPEE en POST/PUT (400). Prévoir des types distincts pour lecture et écriture. Lors de l'édition d'une chambre occupée, transmettre l'état administratif DISPONIBLE ; le backend recalcule l'occupation et continue de renvoyer OCCUPEE si nécessaire. Le tarif ou le type peut ainsi être modifié sans modifier une réservation.

3. **Annulation dédiée.** Bien que l'enum de réservation contienne ANNULEE, POST/PUT refuse cette valeur (400). Utiliser PATCH `/{id}/annulation`, sans corps. Une réservation déjà annulée ne peut pas être modifiée (409). REFUSEE est accepté et ne bloque pas les disponibilités.

4. **Pagination.** Les listes renvoient `{content, page, size, totalElements, totalPages}` et non un tableau brut. Page initiale 0, taille par défaut 20, maximum effectif 100. Tri : `sort=nom,asc`. Le tri par identifiant utilise `id`, et non `idClient`/`idChambre`/`idReservation`. Prévoir une sérialisation des tris multiples en paramètres `sort` répétés plutôt qu'en `sort[]`.

5. **Dates et filtres.** Utiliser des chaînes `YYYY-MM-DD` pour les dates de séjour, sans conversion automatique en Date avec décalage horaire. Fin exclusive ; départ strictement après arrivée. Les disponibilités utilisent `dateArrivee`/`dateDepart`, tandis que les réservations, statistiques et rapports utilisent `dateDebut`/`dateFin`. Pour les réservations filtrées par période, fournir les deux bornes ensemble. Période maximale : 3660 jours. Les dates par défaut du serveur utilisent UTC.

6. **Authentification.** Le login reçoit `{email,password}` et renvoie `{accessToken,tokenType,expiresAt,utilisateur}`. `utilisateur` contient `{id,email,role}`. En-tête protégé : `Authorization: Bearer <accessToken>`. Aucun cookie de session ni endpoint de refresh. Le logout révoque le JWT courant : appeler l'API avec le jeton avant de l'effacer localement. Distinguer un 401 de login (identifiants incorrects) d'un 401 sur une requête protégée (session à renouveler par connexion).

7. **Rôles distincts.** RECEPTIONNISTE accède aux clients, chambres et réservations. DIRECTION accède aux statistiques et rapports. La direction ne dispose pas automatiquement des droits réception. Un 403 ne doit pas déclencher une boucle de reconnexion.

8. **CORS.** Seule l'origine `http://localhost:4200` est autorisée par défaut. Si le frontend Axios utilise un autre port ou hôte, renseigner CORS_ORIGINS avec son origine exacte. `localhost` et `127.0.0.1` sont des origines différentes. Le frontend n'a pas besoin de withCredentials pour cette authentification Bearer.

9. **Erreurs et réponses vides.** Les erreurs applicatives utilisent `{timestamp,status,error,message,path}`. Les suppressions et le logout répondent 204 sans JSON. Les erreurs réseau et certains refus CORS ne disposent pas nécessairement de cette enveloppe ; prévoir un message de secours. Ne pas rejouer automatiquement un POST de réservation après un timeout : il pourrait avoir été validé côté serveur.

10. **Montants.** Les prix et montants sont des nombres JSON, avec deux décimales au maximum en entrée. Le calcul du montant appartient au backend. Éviter de déduire le prix d'une réservation existante du prix actuel de la chambre : `prixNuit` est figé lors de la réservation.

## Corps d'écriture

```json
// ClientRequest
{"nom":"Diallo","prenom":"Aminata","telephone":"+229 12345678","email":"client@example.com"}
```

```json
// ChambreRequest (état d'écriture : DISPONIBLE ou MAINTENANCE)
{"numero":"101","type":"DOUBLE","prix":125.50,"etat":"DISPONIBLE"}
```

```json
// ReservationRequest (statut omis à la création = CONFIRMEE)
{"clientId":1,"chambreId":1,"dateArrivee":"2027-01-10","dateDepart":"2027-01-13"}
```

Les PUT attendent ces mêmes corps complets ; ils ne constituent pas des mises à jour partielles. Les commentaires des exemples servent à la lecture et ne doivent pas être inclus dans le JSON transmis.

## Écarts de documentation identifiés

- Les enums partagés annoncent davantage de valeurs que celles autorisées en écriture : OCCUPEE et ANNULEE nécessitent les précautions ci-dessus. Une génération automatique de services/types depuis Swagger seule ne suffit pas à représenter ces règles métier.
- Les contraintes croisées de dates et de disponibilité sont implémentées dans les services ; les schémas DTO ne les expriment pas entièrement.
- Le paramètre `size` généré indique un minimum de 1 et un défaut de 20, mais aucun maximum. Le plafond de 100 est appliqué à l'exécution et figure dans la description générale de l'API.
- Les codes 400/401/403/404/409/500 sont ajoutés globalement à toutes les opérations. Ils décrivent le format des erreurs mais ne constituent pas une matrice exacte des erreurs possibles par route. Les exemples d'erreur sont génériques.
- La documentation ne spécifie pas les permissions par opération dans des extensions OpenAPI ; les annotations @PreAuthorize des controllers restent la référence pour les rôles.

Ces points doivent guider les mappers et la gestion d'erreurs des services Axios. Aucun changement du comportement métier n'a été effectué pendant cette revue.

## Vérification effective

Le 15 novembre 2026, exécution de `mvn -B -ntp '-Dmaven.repo.local=.local/m2' test` avec le magasin de certificats Windows et DEBUG=false : **BUILD SUCCESS — 22 tests, 0 échec, 0 erreur, 0 ignoré**, durée 1 min 10 s. PostgreSQL temporaire réel, migration Flyway, serveur Tomcat, authentification, permissions, concurrence, statistiques, Swagger UI et CORS vérifiés par la suite existante.

Le document extrait de `/v3/api-docs` est en **OpenAPI 3.1.0**, avec **16 chemins et 24 opérations HTTP**, et 18 schémas. L'opération de login possède bien `security: []`, et le schéma Bearer est présent. Les paramètres de pagination et les enums annoncés ont été inspectés dans le JSON généré et comparés au code.

Fichiers de cette revue : `AUDIT_BACKEND_SWAGGER.md` créé ; `HotelApiTest.java` modifié uniquement pour exporter la spécification ; `target/openapi.json` généré. Journal d'exécution : `.local/audit-backend.log`. Aucun service Axios n'a encore été créé. Aucun backend permanent n'écoutait sur le port 8080 au moment de l'examen ; la validation à l'exécution s'est faite sur une instance de test avec port aléatoire.
