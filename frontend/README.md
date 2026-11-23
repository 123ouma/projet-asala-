# Palais d’Ambre — Frontend de gestion hôtelière

Application React / TypeScript strict / Vite connectée au backend Spring Boot de la racine. Interface française, palette crème / bleu nuit / doré, Tailwind CSS et styles de composants, React Router, Axios, Framer Motion, Lucide, Recharts, React Hook Form, Zod et Sonner.

## Démarrage

Prérequis : Node.js 22 et npm, backend et PostgreSQL configurés selon le README racine.

Terminal backend, à la racine :

```powershell
. .\scripts\Import-Env.ps1
# Avec Docker démarré, si PostgreSQL n'est pas déjà installé :
docker compose up -d db
mvn spring-boot:run
```

Terminal frontend :

```powershell
cd frontend
Copy-Item .env.example .env
npm install
npm run dev
```

Ouvrir **http://localhost:4200**. Se connecter avec un compte RECEPTIONNISTE ou DIRECTION initialisé dans le backend. Aucun compte de démonstration n'est ajouté à la base applicative. Les mots de passe d'initialisation sont définis dans l'environnement backend, jamais dans Vite.

```dotenv
VITE_API_URL=http://localhost:8081/api
VITE_CURRENCY=EUR
```

VITE_CURRENCY définit uniquement la devise d'affichage ; le backend ne définit aucune devise et aucune conversion n'est effectuée. Adapter cette valeur à celle utilisée par l'établissement (ex. XOF). Les variables VITE_* sont publiques : **aucun secret ne doit y être placé**. Redémarrer Vite après modification.

Le port 4200 correspond au CORS actuel du backend. Pour un autre hôte ou port, mettre CORS_ORIGINS à jour côté Spring Boot. Les domaines `localhost` et `127.0.0.1` sont distincts. Il n'y a aucun proxy simulant une API et aucune donnée métier locale de remplacement. En cas de backend indisponible, les écrans affichent une erreur avec Réessayer.

## Fonctionnalités

Réception : tableau de bord avec compteurs provenant des totaux calculés par l'API, dernières réservations, aperçu des disponibilités ; clients avec recherche, tri, pagination, création, modification, détails et suppression confirmée ; chambres avec photographies, recherche exacte du numéro, filtres par catégorie/état, création, édition, détails et suppression ; réservations paginées, recherche, statut, période, création et modification avec sélection de client, chargement des disponibilités, estimation indicative et confirmation backend, consultation détaillée et annulation ; recherche de chambres disponibles par période avec réservation directe.

Direction : dashboard de consultation avec KPI backend, filtres de période, courbe d'occupation, répartition des statuts, occupation par type et arrivées par jour ; écran statistiques ; rapports globaux, journaliers et mensuels, export CSV et impression (enregistrer en PDF depuis le navigateur).

Tous les écrans disposent de chargement, état vide, erreur et nouvelle tentative. Les succès ne sont affichés qu'après une réponse API réussie et les listes sont rechargées après mutation. La direction ne voit et ne peut utiliser aucune action d'administration des clients/chambres/réservations.

## Contrat REST et sécurité

- Les modules dans `src/services` correspondent exclusivement aux routes existantes, détaillées dans `../AUDIT_BACKEND_SWAGGER.md` et Swagger.
- Les listes utilisent `{content,page,size,totalElements,totalPages}`. Pagination serveur ; pas de tableau supposé brut ni de reconstitution des KPI dans React.
- Les corps d'écriture sont construits explicitement et n'incluent jamais les identifiants ou objets de réponse supplémentaires. Les PUT sont complets.
- OCCUPEE est un état calculé de lecture ; l'état administratif transmis est DISPONIBLE ou MAINTENANCE. Une réservation ANNULEE s'obtient uniquement par PATCH d'annulation.
- Les dates de séjour sont des chaînes ISO `YYYY-MM-DD`, avec borne de fin exclusive. Le backend reste responsable du tarif enregistré, du montant, de la disponibilité et de la concurrence.
- Le JWT reste **en mémoire uniquement** : pas de localStorage, pas de sessionStorage, pas de cookie. Un rechargement ou un nouvel onglet nécessite une connexion. `/auth/me` valide le profil après login. Le jeton est transmis en Bearer et son expiration ferme la session.
- Il n'existe pas de route refresh. Un 401 protégé ferme la session ; un 401 de login présente l'erreur d'identifiants. Un 403 est distinct et ne déclenche pas de boucle de reconnexion.
- La déconnexion appelle le backend pour révoquer le JWT avant d'effacer la session mémoire. Si le backend est injoignable, la session locale est fermée et une notification indique que la révocation distante n'a pas été confirmée.
- Les routes React complètent les permissions Spring Security et ne les remplacent pas. Les sources ne journalisent ni identifiants secrets ni jetons.

Les compteurs réception utilisent les `totalElements` des routes paginées autorisées, éventuellement filtrées par état/statut. Aucun endpoint direction n'est utilisé et aucune modification des permissions backend n'a été nécessaire.

Le choix d'un client et d'une chambre est paginé (20 par page), avec recherche distante des clients. En édition, la chambre actuelle reste sélectionnable même si la recherche des disponibilités l'exclut à cause de la réservation en cours : le backend revalide toujours le conflit à l'enregistrement.

## Apparence, médias et accessibilité

Les photographies et la vidéo sont **locales**, dans `src/assets`. Les sources et licences sont recensées dans `src/assets/SOURCES.md`. Les photographies illustrent des catégories et ne constituent pas une photographie de chaque chambre réelle (aucun champ photo n'existe dans le backend).

La connexion propose une vidéo MP4 muette en boucle, une image de repli et un contrôle pause/lecture. La lecture dépend des règles du navigateur. Le mode d'animations réduites supprime la vidéo et les mouvements superflus. Les animations Framer Motion sont réglées par `reducedMotion="user"` ; les graphiques et CSS respectent aussi cette préférence.

Navigation adaptée aux petits écrans, menu mobile, formulaires responsives, tableaux défilants, graphiques redimensionnables, focus visible, labels liés aux champs, erreurs reliées aux champs, modales avec rôle dialog, focus contenu, Échap et retour au focus précédent, lien d'évitement vers le contenu.

## Vérifications

```powershell
npm run build
npm test
```

La construction exécute TypeScript puis Vite et produit `dist/`. Les pages et Recharts sont chargés en modules séparés. `npm run preview` sert le build sur le port 4200. Un hébergement de production doit rediriger les routes React vers `index.html` et autoriser l'origine HTTPS frontend dans le CORS backend.

Les tests unitaires vérifient la sérialisation des paramètres Spring, les messages d'erreurs, les validations, la confirmation, la pagination et la prévention des doubles soumissions.

### Parcours navigateur réels, avec PostgreSQL isolé

Préparer le serveur de test depuis la racine :

```powershell
mvn test-compile dependency:build-classpath '-Dmdep.outputFile=.local/frontend-test.classpath'
cd frontend
npm run test:e2e
```

Ces tests démarrent un PostgreSQL éphémère et le backend sur **18080**, puis Vite sur **4200**. Ces deux ports doivent être libres. `FrontendIntegrationServer` existe seulement dans `src/test` et n'est pas inclus dans le JAR de production. Il n'utilise ni les secrets ni les tables de votre base applicative. Ses identifiants fixes sont des données de test exclusivement. Playwright démarre Chrome en mode headless.

La fin des tests transmet un signal local au lanceur Java pour fermer Spring Boot et PostgreSQL avant d'arrêter les processus Windows.

Par défaut, la configuration utilise le Chrome Windows installé sous `C:\Program Files\Google\Chrome\Application\chrome.exe`. Sur un autre poste, définir PLAYWRIGHT_CHROME_PATH vers un navigateur Chromium installé. Les tests couvrent la connexion, les mutations réelles et leur persistance, la disponibilité, les conflits, la suppression protégée, la direction, le CSV, les rôles, la déconnexion, le mode réduit, la vidéo et le mobile. L'indisponibilité est testée en faisant échouer les connexions réseau API, sans injecter de données métier fictives.

Les captures et traces sont produites sous `test-results/`, ignoré par Git. Le dossier n'est pas une base de données.

### Certificats de ce poste

L'installation a nécessité le magasin de confiance Windows. Le certificat public exporté localement dans `../.local/windows-ca.pem` peut être utilisé sans désactiver TLS :

```powershell
$env:NODE_EXTRA_CA_CERTS=(Resolve-Path '..\.local\windows-ca.pem').Path
npm install
```

Pour Maven sur ce poste, les commandes exécutées utilisent aussi `'-Dmaven.repo.local=.local/m2'` et `$env:MAVEN_OPTS='-Djavax.net.ssl.trustStoreType=Windows-ROOT -Djavax.net.ssl.trustStore=NONE'` depuis la racine. Ces chemins de cache ne sont pas nécessaires sur un poste dont les certificats Java/npm sont déjà configurés.

## Organisation

`components/common` : boutons, modales, états, pagination, métriques et cartes. `components/layout` : navigation et shell. `components/reservations` : formulaire et tableau. `components/statistics` : graphiques et période. `pages/auth`, `pages/receptionist`, `pages/direction` : écrans. `services` : API et modules REST. `contexts` : authentification. `hooks` : chargement annulable et recherche différée. `validations` : Zod. `types` : DTO distincts. `utils` : formatage et CSV. `styles` : identité visuelle et responsive. `e2e` : parcours de navigateur.

Le backend principal n'a pas été modifié pour ce frontend. Le plan d'implémentation est dans PLAN.md. Les résultats réellement obtenus figurent dans RAPPORT_FRONTEND.md.
