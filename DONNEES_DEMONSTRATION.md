# Données de démonstration — Palais d’Ambre

Jeu fictif créé dans PostgreSQL local `hotel` pour le **16 novembre 2026**. Les deux comptes existants ont été conservés.

| Table | Nombre total vérifié |
|---|---:|
| clients | 10 |
| chambres | 12 |
| reservations | 18 |
| maintenances | 1 |
| utilisateurs | 2 |

Chambres : 4 SIMPLE, 5 DOUBLE, 3 SUITE. Réservations : 15 CONFIRMEE et 3 ANNULEE ; 8 arrivées en octobre 2026 et 10 en novembre 2026. Un séjour commencé en octobre se termine le 2 novembre.

Au 16 novembre 2026 : **3 chambres occupées, 8 disponibles et 1 en maintenance**. Taux journalier calculé par StatisticsService : 27,27 % (3 chambres occupées sur 11 réservables).

- Disponible cette nuit : **PA-102**, SIMPLE, tarif 70,00 par nuit ; arrivée future le 19 novembre.
- Séjour en cours : réservation **12**, **Karim Benali**, chambre **PA-101**, du **14 au 18 novembre 2026**, 4 nuits à 65,00, montant enregistré **260,00**. Départ exclu de l'occupation.
- Autres séjours en cours : Claire Martin, PA-202, du 15 au 20 novembre ; Koffi Mensah, PA-301, du 16 au 19 novembre.
- Maintenance : **PA-303**, depuis le 16 novembre 2026, sans date de fin fixée.

Les montants n'ont pas de devise stockée dans le backend ; l'interface utilise sa devise d'affichage configurée. Les personnes et coordonnées sont fictives ; les emails clients utilisent le domaine réservé `.example`.

## Réexécuter

```powershell
Set-Location -LiteralPath 'C:\Users\PC\Desktop\projet asala'
& "$env:WINDIR\System32\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -ExecutionPolicy Bypass -File .\scripts\Seed-Demo.ps1
```

Le script utilise les accès chiffrés de `.local/backend.local.clixml`. Il vérifie les deux rôles ; s'il en manque un, il appelle `Initialize-Accounts.ps1` avec saisie locale des mots de passe.

Le jeu est fixé à octobre/novembre 2026, sans décalage automatique lors d'une réexécution. Les emails, numéros PA-* et tuples client/chambre/dates retrouvent les données existantes sans les recréer. Aucun compte, client ou tarif existant n'est réinitialisé. Le jeu inchangé est rejoué pour vérifier que les nombres restent identiques.

Chaque passage est transactionnel, avec un verrou PostgreSQL dédié pour sérialiser les imports simultanés. Aucun effacement ni désactivation de contrainte.

## Services et historique

ClientService et ChambreService créent les fiches. ReservationService.create contrôle les périodes, verrouille les chambres et calcule les montants. Les trois annulations utilisent ReservationService.cancel. La maintenance utilise ChambreService.update. Les événements sont traités après commit.

Le backend interdit un séjour antérieur à la mise en service de sa chambre. **Seules les chambres nouvellement créées par ce jeu** reçoivent le 1er octobre 2026 comme date de mise en service avant les réservations historiques. Cette métadonnée est initialisée dans la transaction ; aucune règle globale ni chambre préexistante n'est modifiée pour contourner les disponibilités.

L'outil `src/test/java/com/hotelreservation/DemoDataSeeder.java` est exclu du JAR de production. Il ouvre temporairement un contexte Spring sur un port local automatique, utilise les services contre `hotel`, puis le ferme. Le backend existant sur **8081** reste actif et lit immédiatement ces données.

Rapport : `.local/demo-seed-report.json`. Journaux : `.local/demo-seed.log`, `.local/demo-seed-build.log`. Les contrôles SQL indépendants ont confirmé **0 chevauchement confirmé** et **0 montant incohérent**. Les rapports des deux mois sont calculés par StatisticsService.

Le script complet a aussi été exécuté une seconde fois : les totaux avant/après sont restés 10/12/18/1/2, sans nouvelle réservation ni nouvelle période de maintenance. Le premier rapport est conservé dans `.local/demo-seed-first-report.json`. Taux d'occupation calculés pour les mois complets : octobre 6,72 %, novembre 8,70 %.

Dans l'interface, rechercher PA-102 dans Chambres ou 12 dans Réservations. Pour Disponibilités, choisir le 16 novembre au 17 novembre 2026. Pour les rapports direction, choisir octobre ou novembre 2026, avec une fin exclusive.
