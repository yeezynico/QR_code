# Conventions back-end

## Stack
- Node.js 26 (LTS) + Express, dans Docker ([docker.md](docker.md))
- Base de données : PostgreSQL sur Supabase (voir le dossier [SQL/](SQL/))
- Temps réel : Socket.io ([temps-reel.md](temps-reel.md))
- Emails : Mailtrap ([emails.md](emails.md))

## Structure du code back (Node.js + Express)

Le code du back est dans le dossier **`server/`**, à la racine du projet
(à ne pas confondre avec `IA/back/`, qui est la documentation).

Le code est rangé en **5 dossiers** : `routes`, `middlewares`, `controllers`, `models` et `tests`.
Il n'y a pas de dossier `services` (décidé le 2026-12-17).

```
server/
├── Dockerfile              construction du conteneur du back
├── db/init.sql             création des tables PostgreSQL (rejoué à chaque démarrage, IF NOT EXISTS)
├── db/seed.ts              comptes de test pour le local (npm run seed)
├── src/
│   ├── index.ts            crée les tables manquantes, puis lance le serveur HTTP (API + Socket.io)
│   ├── app.ts              crée l'application Express et branche les middlewares et les routes
│   ├── socket.ts           Socket.io : connexion avec token, session:join / leave, emitToSession
│   ├── mail.ts             envoi d'emails avec Mailtrap (sendMail)
│   ├── routes/             les URL de l'API et qui a le droit de les appeler
│   │   ├── auth.routes.ts  login, logout, me, forgot-password, reset-password
│   │   ├── users.routes.ts
│   │   ├── classes.routes.ts
│   │   ├── sessions.routes.ts      sessions, + /:id/qr-code et /:id/attendances
│   │   └── attendances.routes.ts   POST /api/attendances (signer)
│   ├── middlewares/        ce qui passe avant ou après chaque requête
│   │   ├── logger.ts       une ligne de log par requête (200, 201, 400, 403…)
│   │   ├── auth.ts         requireAuth (connecté ?), authenticate (token → utilisateur), requireRole (bon rôle ?)
│   │   ├── cors.ts         CORS de l'API et de Socket.io (CORS_ORIGIN)
│   │   └── errorHandler.ts HttpError, getId, getBody, et toute erreur → { "error": "message" }
│   ├── controllers/        vérifie les données, appelle le model, renvoie la réponse
│   │   ├── auth.controller.ts  login (vérifie le mot de passe, crée le token JWT), logout, me, forgotPassword, resetPassword
│   │   ├── users.controller.ts
│   │   ├── classes.controller.ts
│   │   ├── sessions.controller.ts     + getSessionFor (404 / 403 si pas la session du teacher)
│   │   ├── qr-codes.controller.ts
│   │   ├── attendances.controller.ts  + envoie attendance:signed en direct
│   │   └── realtime.controller.ts     qui peut suivre une session en direct (Socket.io)
│   └── models/             les requêtes SQL
│       ├── db.ts           connexion à PostgreSQL, partagée par tous les models
│       ├── schema.ts       createMissingTables : joue db/init.sql au démarrage
│       ├── users.model.ts
│       ├── classes.model.ts
│       ├── sessions.model.ts
│       ├── qr-codes.model.ts
│       ├── attendances.model.ts
│       └── password-resets.model.ts  jetons « mot de passe oublié »
└── tests/                  tests Vitest + supertest
    ├── helpers.ts          faux utilisateurs et création de tokens pour les tests
    ├── auth.routes.test.ts
    ├── users.routes.test.ts
    ├── classes.routes.test.ts
    ├── sessions.routes.test.ts
    ├── qr-codes.routes.test.ts
    ├── attendances.routes.test.ts
    ├── cors.test.ts
    ├── socket.test.ts      vrai serveur sur un port libre + socket.io-client
    ├── schema.test.ts      init.sql rejouable sans risque (IF NOT EXISTS, pas de DROP)
    ├── password-reset.test.ts
    ├── mail.test.ts
    └── logger.test.ts
```

### Le rôle de chaque dossier

| Dossier | Rôle | Exemple |
|---------|------|---------|
| `routes/` | Associe une URL à un controller, avec les middlewares de droits | `router.post('/', requireRole('admin'), usersController.create)` |
| `middlewares/` | Code commun à toutes les requêtes : logs, connexion, rôle, erreurs | `requireAuth` renvoie 401 si le token est absent |
| `controllers/` | Vérifie les données reçues, applique les règles, appelle le model, choisit le code HTTP | `create` vérifie l'email, hashe le mot de passe, renvoie 201 |
| `models/` | Parle à la base de données, uniquement en SQL | `findById(id)` fait `SELECT ... FROM users WHERE id = $1` |
| `tests/` | Teste chaque route avec un rôle autorisé et un rôle interdit, base simulée | `doit renvoyer 403 pour un student` |

### Le chemin d'une requête

```
POST /api/users
  → middlewares/logger.ts         démarre le chrono
  → routes/users.routes.ts        trouve la route
  → middlewares/auth.ts           requireAuth (401 ?) puis requireRole (403 ?)
  → controllers/users.controller.ts  vérifie les données (400 ?), appelle le model
  → models/users.model.ts         INSERT INTO users …
  ← controller                    répond 201 + l'utilisateur en JSON
  ← middlewares/logger.ts         écrit : INFO POST /api/users 201 12ms user=1(admin)
```

En cas d'erreur, le code fait `throw new HttpError(code, message)` et `middlewares/errorHandler.ts`
renvoie `{ "error": message }`.

### Ajouter une nouvelle ressource (ex. `classes`)

1. `src/models/classes.model.ts` : les requêtes SQL.
2. `src/controllers/classes.controller.ts` : une fonction par route.
3. `src/routes/classes.routes.ts` : les URL, avec `requireAuth` et `requireRole`.
4. Dans `src/app.ts` : `app.use('/api/classes', classesRoutes)`.
5. `tests/classes.routes.test.ts` : les tests.
6. Reporter les routes dans [api.md](api.md).

## Règles
- La logique métier va dans les controllers, pas dans les routes ; le SQL va dans les models.
- Une erreur se signale avec `throw new HttpError(code, message)` (importé de `middlewares/errorHandler.ts`).
  Express 5 transmet aussi les erreurs des fonctions `async`, sans `try/catch`.
- L'utilisateur connecté est dans `res.locals.user` (rempli par `requireAuth`).
- Les requêtes SQL utilisent toujours des paramètres (`$1`, `$2`…), jamais de concaténation de valeurs.
- Les models ne sélectionnent jamais `password_hash` dans les colonnes renvoyées.
- Chaque requête est loguée par `middlewares/logger.ts` (voir [api.md](api.md#logs)).
- _à compléter_

## Voir aussi
- Index du back : [index.md](index.md)
- Liste des API : [api.md](api.md)
- Tests unitaires : [../test/tests-unitaires.md](../test/tests-unitaires.md)