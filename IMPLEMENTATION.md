# Audit et plan

Le 15 novembre 2026, le dossier de travail est vide. Aucun fichier existant, backend ou frontend à préserver. Java 21 et Maven sont disponibles ; le moteur Docker n'est pas démarré.

## Ordre de réalisation
1. Maven / Spring Boot 3.5, configuration externe et PostgreSQL.
2. Entités, repositories et migration Flyway avec contraintes SQL.
3. JWT signé, BCrypt, révocation persistée et autorisations par rôle.
4. CRUD clients et chambres, recherche paginée et validation.
5. Disponibilités et réservations transactionnelles avec verrou chambre et exclusion PostgreSQL.
6. Statistiques, rapports et événements après commit.
7. Erreurs uniformes, Swagger, tests unitaires et intégration PostgreSQL.
8. README, collection Postman et vérification Maven.

## Décisions métier
- Périodes semi-ouvertes [arrivée, départ), sans interdiction des dates passées pour permettre la saisie de l'historique.
- Les créations sont confirmées par défaut ; un refus explicite conserve une trace sans bloquer la chambre.
- OCCUPEE est calculé à partir des réservations confirmées pour la journée ; seule la maintenance est gérée manuellement.
- Le tarif par nuit est figé lors de la réservation ; un changement de chambre recalcule ce tarif. Une modification de dates conserve le tarif figé.
- La maintenance est historisée par date et exclue des chambres-nuits du dénominateur. Le passage en maintenance est refusé en présence d'une réservation confirmée actuelle ou future ; sortir de maintenance prend effet le jour même.
- Les rapports utilisent les périodes de séjour (pas la date de saisie), avec bornes de fin exclusives. Les chambres créées après une journée ne contribuent pas à sa capacité.
- Comptes initiaux créés uniquement sur activation explicite avec secrets fournis via environnement ; aucun compte de démonstration.
- Les deux rôles ont des permissions distinctes conformément au cahier des charges.
