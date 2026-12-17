# Routes des utilisateurs

- **Date :** 2026-12-17
- **Contexte :** suite du back-end, création des routes `/api/users` avec les logs et les codes HTTP
- **Message de commit prévu :** `feat(back): crée les routes des utilisateurs`

## Demande initiale

« Crée les routes et commence uniquement par la partie user en termes de route et ajoute bien les logs
avec les 200, 201, 400, 403… comme ce qui est écrit dans mon archi IA. »

« Une fois le backend créé, fais les tests unitaires et vérifie que tout le reste passe. »

## Questions de l'IA et réponses de l'utilisateur

| Question | Réponse |
|----------|---------|
| Authentification : token JWT, cookie de session ou faux middleware temporaire ? | **Token JWT** |
| Dépendances : pg + bcrypt, pg + bcryptjs ou pg + argon2 ? | **pg + bcrypt** |
| Logs : middleware maison, morgan ou pino ? | **Middleware maison** |
| Tests : Vitest + supertest, Jest + supertest ou pas de tests ? | **Vitest + supertest** |
| Format des erreurs : `{ "error": "message" }` ou `{ error: { code, message } }` ? | **`{ "error": "message" }`** |
| Créer, modifier ou supprimer un compte admin (« à décider ») : refuser en 403 ou autoriser ? | « Si je suis admin, supprimer un compte peu importe son rôle, ça supprime. » → suppression autorisée pour tout rôle ; la création d'un admin reste à décider (403) |
| Supprimer un utilisateur qui a des sessions ou des présences : refuser (409) ou supprimer en cascade ? | **Supprimer en cascade** |
| Mot de passe : 8 caractères min, 12 min, ou 8 min + majuscule/minuscule/chiffre ? | **8 caractères minimum** |
| « À quoi sert le service ? » → garder la couche service ou la fusionner dans les controllers ? | « Je ne comprends pas le service, je préfère le retirer. » → **pas de couche services** |
| « Le dossier config sert à quoi ? » → le garder ou le déplacer dans `models/` ? | « Fais simple, très simple » (l'utilisateur parlait de l'explication ; l'IA a simplifié le code par erreur) → l'utilisateur a choisi de **garder la version simplifiée** |

Demande suivante : « Laisse la structure de code comme cela et ajoute dans le backend la structure du code
en Node.js et Express : controllers, middlewares, models, routes et tests. »

## Résumé

- **Routes `/api/users`** : liste (admin : tous, teacher : les étudiants de sa classe), voir, créer,
  modifier, supprimer (admin). Codes : 200, 201, 204, 400, 401, 403, 404, 409, 500.
  `PATCH /api/users/me` non codée (à décider).
- **Structure** `server/src/` : `routes/`, `middlewares/` (logger, auth JWT + rôle, errorHandler),
  `controllers/`, `models/` (dont `db.ts`) ; tests dans `server/tests/`.
- **Logs** : une ligne par requête, INFO (2xx), WARN (4xx), ERROR (5xx), avec l'utilisateur et le motif
  de l'erreur ; jamais le corps de la requête.
- **Base** : `ON DELETE CASCADE` dans `server/db/init.sql` (rejouer avec `docker compose down -v`).
- **Docker** : variable `JWT_SECRET` à ajouter dans le `.env`.
- **Doc IA** mise à jour : `api.md` (codes, format des erreurs, logs, JWT), `droits-par-role.md`,
  `conventions.md` (structure du code), `regles-back.md` (pas de services), schéma, tests, Docker.
- **Tests** : 55 tests Vitest + supertest ; base et bcrypt simulés.

## Vérifications (avant le commit)

| Vérification | Commande | Résultat |
|--------------|----------|----------|
| Tests unitaires du back | `cd server && npm test` | ✅ 55 / 55 tests passent (2 fichiers) |
| Typage du back | `cd server && npx tsc --noEmit` | ✅ aucune erreur |
| Build du front | `cd client && npm run build` | ✅ réussi (front non modifié) |
| Lint du front | `cd client && npm run lint` | ✅ aucune erreur |
| Serveur lancé en vrai (sans base) | `npx tsx src/index.ts` + `curl` | ✅ `/api/health` 200, sans token 401, token invalide 401, route inconnue 404, logs écrits |

Un bug a été trouvé par les tests et corrigé : sans `JWT_SECRET`, le serveur renvoyait 401 au lieu de 500.

Non testé avec Docker par l'IA. Pas encore de route `POST /api/auth/login` pour obtenir un vrai token.
