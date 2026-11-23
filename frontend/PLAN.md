# Plan frontend React

Audit : backend Spring Boot à la racine, aucun frontend existant. Contrat relu dans AUDIT_BACKEND_SWAGGER.md et target/openapi.json. JWT Bearer sans refresh, rôles distincts, réponses paginées, corps d'écriture distincts des réponses, OCCUPEE en lecture seulement et annulation par PATCH dédié.

1. React / TypeScript strict / Vite, Tailwind, assets locaux et services Axios typés.
2. AuthContext avec session mémoire, validation /auth/me, expiration et routes par rôle.
3. Layout responsive, login avec ambiance vidéo, composants accessibles et animations réduites selon les préférences.
4. Réception : dashboard, clients, chambres, disponibilités, réservations avec sélection paginée des clients et disponibilité vérifiée par l'API.
5. Direction : KPI, quatre graphiques, statistiques, rapports, CSV et impression.
6. Tests de formulaires/services et parcours navigateur branché sur Spring Boot et PostgreSQL réels ; build TypeScript / Vite.
7. Documentation d'installation, configuration et limites vérifiées.

Décisions : frontend servi sur localhost:4200 (CORS backend existant). Aucun endpoint métier ajouté. Les compteurs du dashboard réception sont les totalElements des endpoints paginés filtrés, calculés par PostgreSQL. Pas de données de démonstration dans l'application. Les images représentent des catégories de chambres, le backend ne stockant pas de photographie par chambre. Les montants n'ayant pas de devise définie dans le backend, la devise d'affichage est configurable (EUR par défaut, sans conversion). Session JWT conservée seulement en mémoire : un rechargement de page demande une nouvelle connexion. Les tests seuls utilisent des comptes éphémères. Projet livré localement pour fonctionner avec le backend Java local.
