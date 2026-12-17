# Socket.io : présence en direct

- **Date :** 2026-12-17
- **Contexte :** après le merge du CORS (PR #21). Ordre prévu : CORS, puis Socket.io, puis mot de passe oublié.
- **Message de commit prévu :** `feat(back): ajoute Socket.io pour la présence en direct`

## Demande initiale

« Passons à la suite : installe Socket.io, puis fais les tests unitaires, teste en console de ton côté, pas de
régression, pas de bug, et dis-moi les tests à faire de mon côté si besoin (en sachant que je n'ai pas encore le front). »

## Questions de l'IA et réponses de l'utilisateur

| Question | Réponse |
|----------|---------|
| Quels usages coder ? (présence en direct, QR code poussé, confirmation étudiant) | **Présence en direct** uniquement |
| Qui voit les signatures arriver en direct ? | **Le prof et l'admin** (jamais un étudiant) |

## Résumé

- **`socket.io`** (dépendance) et **`socket.io-client`** (dépendance de dev, pour les tests) installés.
- **`src/socket.ts`** : connexion avec le token JWT, `session:join` / `session:leave`, logs ; `src/index.ts` lance
  l'API et Socket.io sur le même port.
- **`controllers/realtime.controller.ts`** : prof (ses sessions) et admin (toutes) peuvent suivre une session ;
  `POST /api/attendances` envoie `attendance:signed` (même format qu'une ligne de la feuille d'émargement).
- **Factorisation sans changement de comportement** : `authenticate` (token → utilisateur) dans `middlewares/auth.ts`
  et `middlewares/cors.ts`, partagés par l'API et Socket.io.
- **Doc IA** : `temps-reel.md` réécrit (événements, droits, exemple front), `api.md`, `conventions.md`, `droits-par-role.md`.

## Vérifications (avant le commit)

| Vérification | Commande | Résultat |
|--------------|----------|----------|
| Tests unitaires du back | `cd server && npm test` | ✅ 196 / 196 (dont 31 Socket.io), 3 passages stables |
| Les tests détectent un bug | bug volontaire (student accepté, événement non envoyé) | ✅ 3 tests échouent à chaque fois, code restauré |
| Typage et code mort | `npx tsc --noEmit --noUnusedLocals --noUnusedParameters` | ✅ aucune erreur |
| Test en console, vraie base | Postgres jetable + vrai serveur + `socket.io-client` | ✅ 22 / 22 (droits, direct, 409, leave) |
| Non-régression de l'API | parcours complet sur base remise à zéro | ✅ 38 / 38 |
| Vrai conteneur Docker | `docker compose up --build -V server` | ✅ démarre, CORS OK, connexion sans token refusée |
| Logs | | ✅ aucune erreur 500, aucun token ni secret écrit |
