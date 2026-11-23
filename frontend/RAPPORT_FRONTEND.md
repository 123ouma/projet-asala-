# Livraison du frontend Palais d’Ambre

## Application réalisée

Application React / TypeScript strict créée dans `frontend/`, connectée aux 24 opérations REST existantes via sept modules Axios et un client HTTP central. Le plan et les décisions sont dans PLAN.md ; le contrat et ses particularités ont été examinés avant l'implémentation dans l'audit backend/Swagger à la racine.

L'identité visuelle utilise le crème #F7F5F0, le bleu nuit #172337, le doré #C6A15B et des titres à empattements. Sidebar et navbar responsives, cartes photographiques, tableaux, filtres, modales, notifications, états vides, squelettes et erreurs avec nouvelle tentative. Les transitions Framer Motion, le CSS et Recharts respectent les préférences de mouvements réduits.

## Fonctionnalités livrées

| Espace | Fonctionnalités |
|---|---|
| Connexion | Email/mot de passe validés, visibilité du mot de passe, JWT en mémoire, profil /auth/me, expiration, déconnexion avec révocation, orientation selon le rôle |
| Réception / dashboard | Six compteurs provenant des totaux serveur, dernières réservations et aperçu des disponibilités |
| Clients | Ajout, consultation, édition, recherche nom/prénom/email/téléphone, tri, pagination et suppression confirmée respectant l'historique |
| Chambres | Cartes photographiques, détails, ajout, édition, recherche exacte par numéro, filtres par état/type, pagination et suppression confirmée |
| Réservations | Liste, recherche, statut/période, pagination, détails, création, édition, montant indicatif et enregistré, annulation confirmée |
| Disponibilités | Dates, disponibilité serveur, cartes, pagination et réservation directe de la chambre choisie |
| Direction / dashboard | KPI backend et quatre graphiques : occupation, statuts, catégories et arrivées par période |
| Direction / statistiques | Analyse de période avec les mêmes séries réelles |
| Direction / rapports | Résumé, détails journaliers, synthèses mensuelles, filtres, CSV et impression/PDF navigateur |

Les succès sont émis uniquement après confirmation de l'API. Les listes sont rechargées après mutation. Les données ne sont jamais conservées dans localStorage ou sessionStorage, et aucun jeu de données fictif n'est utilisé par l'application.

## Intégration et règles conservées

- URL configurable VITE_API_URL, port frontend 4200 correspondant au CORS backend existant.
- Protection React par rôle et maintien des permissions Spring Security distinctes. Aucun droit de réception ajouté à la direction.
- DTO d'entrée séparés des réponses, corps d'écriture explicitement construits, tris Spring sérialisés en paramètres répétés.
- OCCUPEE réservé à la lecture ; maintenance/en service modifiables. ANNULEE obtenu par la route PATCH dédiée.
- Le client est sélectionné depuis une recherche serveur paginée ; les chambres disponibles sont chargées depuis le backend après choix des dates. Le tarif estimé est indicatif et le montant confirmé provient de la réponse enregistrée.
- Pas de refresh JWT inventé. Un 401 protégé ferme la session ; un 403 ne provoque pas de reconnexion automatique. Aucune répétition automatique des mutations après timeout.
- Les compteurs réception utilisent les totalElements calculés côté serveur par les routes autorisées. Les taux et les rapports ne sont pas recalculés dans React.
- Les dates sont conservées en chaînes ISO et les bornes de fin exclusives. La devise d'affichage est configurable ; aucune conversion n'est effectuée.

## Médias et vérification visuelle

Six photographies et une vidéo MP4 d'environ 5 Mo sont intégrées localement. Les images illustrent l'hôtel, la réception, les catégories de chambres et les espaces de détente. Les sources et licences figurent dans `src/assets/SOURCES.md`. La vidéo de connexion est muette, en boucle et contrôlable ; une image reste disponible en repli. Elle n'est pas montée sur petit écran ni en mode mouvements réduits.

L'interface est vérifiée dans Chrome, avec captures desktop, mobile et tablette produites sous `test-results/`. Les champs utilisent des labels liés par identifiant ; les erreurs sont associées au contrôle. Les modales capturent le focus et le rendent au déclencheur. Les tableaux défilent dans leur conteneur sur mobile ; les grilles et graphiques s'adaptent à la largeur.

## Exécution

Après configuration et démarrage du backend / PostgreSQL, depuis `frontend/` :

```powershell
npm install
npm run dev
```

Adresse : **http://localhost:4200**. Se connecter avec les comptes initialisés côté backend. Le frontend ne crée aucun compte applicatif et n'embarque aucun mot de passe. Les variables publiques disponibles sont décrites dans `.env.example` et le README.

## Fichiers et périmètre

Tout le dossier frontend a été créé. Le README racine comporte un lien vers son installation. Le seul ajout Java de cette mission est `src/test/java/com/hotelreservation/FrontendIntegrationServer.java`, pour les parcours de navigateur sur PostgreSQL éphémère ; il est exclu du JAR de production. Aucun controller, service, migration ou permission métier du backend principal n'a été modifié.

Le lanceur de test Java initialise exclusivement des comptes à usage de test dans une base temporaire, sur le port 18080. Les tests navigateur effectuent les opérations REST réelles et n'interagissent pas avec votre base applicative. Ils ne nécessitent pas Docker.

## Limites explicites

- Le déploiement permanent et la base applicative nécessitent les variables d'environnement et les comptes propres à l'établissement. Aucun secret de production n'a été créé.
- Le JWT étant seulement en mémoire, un rechargement ou un nouvel onglet nécessite une nouvelle connexion.
- Les photographies sont des illustrations par catégorie, le backend n'exposant aucun champ photo par chambre.
- Les rapports reprennent les données et limites du backend : historique modifiable, types de chambre actuels et périodes bornées à 3660 jours.
- Le PDF est l'impression du navigateur ; aucun endpoint PDF serveur n'a été inventé.
- Les tests navigateur ont été réalisés sur Chrome Windows ; une matrice Safari/Firefox n'a pas été exécutée.

## Résultats finaux vérifiés

| Vérification | Résultat |
|---|---|
| Installation npm et fichier de verrouillage | Réussis |
| `npm run build` (TypeScript strict puis Vite) | Réussi, dernière construction en 1 min 46 s |
| Styles de production | Six couleurs de statuts et variantes de boutons présentes dans le CSS final |
| `npm test` | 9 tests réussis, aucun échec |
| Compilation Java du serveur de test | BUILD SUCCESS |
| `npm run test:e2e` | 5 parcours réussis, aucun échec, dernière suite en 3,6 min |

Les cinq parcours de la suite finale :

1. Connexion invalide puis valide, client créé/consulté/modifié, chambre créée/filtrée/modifiée, recherche de disponibilité, réservation enregistrée (450), modification enregistrée (600), annulation, protection de l'historique, déconnexion, connexion direction, KPI/graphiques, rapport, téléchargement CSV, mobile et tablette sans débordement horizontal.
2. Création puis suppression de client et chambre sans historique, avec confirmation et rechargement des listes.
3. Deux opérations réelles concurrentes : une réservation effectuée via l'API après sélection de la chambre dans le formulaire entraîne un conflit 409 visible à la soumission du formulaire. La fermeture de session frontend est également exercée par l'événement utilisé par son minuteur d'expiration, sans attendre une heure.
4. Échec des connexions réseau API, affichage d'erreur sur Clients, reprise via Réessayer après rétablissement, puis refus d'une route direction pour la réception.
5. Connexion mobile, visibilité du mot de passe, absence de débordement, mouvements réduits, photographie locale chargée et vidéo locale prête à lire en desktop.

Les parcours utilisent des comptes et données écrits dans PostgreSQL temporaire via les véritables endpoints ; aucun résultat API réussi n'est fabriqué. La validation serveur des JWT expirés est couverte par la suite backend précédemment exécutée pendant son audit. Le comportement frontend sur expiration est testé séparément comme indiqué ci-dessus.

Preuves locales : `.local/frontend-build-final.log`, `.local/frontend-server-final.log`, `.local/frontend-e2e-release.log` à la racine. Captures finales : `test-results/connexion-desktop.png`, `connexion-mobile.png`, `direction-desktop.png`, `chambres-mobile.png`, `chambres-tablette.png`. Ces caches et résultats de test sont ignorés par Git. Les sources et configurations sont conservées dans les fichiers livrés.

Les corrections issues de la vérification comprennent l'association accessible des labels aux contrôles, la conservation des écrans pendant les transitions de routes, la prévention des doubles soumissions, la conservation des choix paginés et la préservation des classes de statuts par Tailwind. L'infrastructure de test ferme explicitement Spring Boot et PostgreSQL via un signal de fin local avant la terminaison Windows.

## Inventaire frontend

Le dossier contient les fichiers ci-dessous, hors dépendances, construction et résultats temporaires.

```text
frontend\.env.example
frontend\.gitignore
frontend\.prettierignore
frontend\.prettierrc.json
frontend\e2e\hotel.spec.ts
frontend\e2e\teardown.ts
frontend\index.html
frontend\package.json
frontend\package-lock.json
frontend\PLAN.md
frontend\playwright.config.ts
frontend\postcss.config.js
frontend\public\favicon.svg
frontend\RAPPORT_FRONTEND.md
frontend\README.md
frontend\scripts\e2e-backend.mjs
frontend\src\App.tsx
frontend\src\assets\images\double.jpg
frontend\src\assets\images\hotel.jpg
frontend\src\assets\images\lounge.jpg
frontend\src\assets\images\reception.jpg
frontend\src\assets\images\simple.jpg
frontend\src\assets\images\suite.jpg
frontend\src\assets\SOURCES.md
frontend\src\assets\videos\ambiance.mp4
frontend\src\components\common\RoomCard.tsx
frontend\src\components\common\UI.test.tsx
frontend\src\components\common\UI.tsx
frontend\src\components\layout\AppLayout.tsx
frontend\src\components\reservations\ReservationForm.tsx
frontend\src\components\reservations\ReservationTable.tsx
frontend\src\components\statistics\OccupationCharts.tsx
frontend\src\components\statistics\PeriodFilter.tsx
frontend\src\contexts\AuthContext.tsx
frontend\src\hooks\useResource.ts
frontend\src\main.tsx
frontend\src\pages\auth\LoginPage.tsx
frontend\src\pages\direction\DashboardPage.tsx
frontend\src\pages\direction\ReportsPage.tsx
frontend\src\pages\receptionist\AvailabilityPage.tsx
frontend\src\pages\receptionist\ClientsPage.tsx
frontend\src\pages\receptionist\DashboardPage.tsx
frontend\src\pages\receptionist\ReservationsPage.tsx
frontend\src\pages\receptionist\RoomsPage.tsx
frontend\src\routes\ProtectedRoute.tsx
frontend\src\services\api.test.ts
frontend\src\services\api.ts
frontend\src\services\authService.ts
frontend\src\services\chambreService.ts
frontend\src\services\clientService.ts
frontend\src\services\reportService.ts
frontend\src\services\reservationService.ts
frontend\src\services\statisticsService.ts
frontend\src\styles\index.css
frontend\src\test\setup.ts
frontend\src\types\index.ts
frontend\src\utils\format.ts
frontend\src\validations\index.ts
frontend\tailwind.config.js
frontend\tsconfig.json
frontend\vite.config.ts
```
