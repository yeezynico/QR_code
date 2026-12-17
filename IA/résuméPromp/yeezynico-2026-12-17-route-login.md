# Route de login

- **Date :** 2026-12-17
- **Contexte :** suite du back-end, après le merge des routes `/api/users` (PR #13)
- **Message de commit prévu :** `feat(back): ajoute la route de login`

## Demande initiale

« Maintenant fais la route de login. »

## Questions de l'IA et réponses de l'utilisateur

| Question | Réponse |
|----------|---------|
| Durée de validité du token JWT : 8 heures, 1 heure ou 7 jours ? | **8 heures** |
| Protection contre le bruteforce : pas maintenant, ou express-rate-limit ? | « Pas de sujet là-dessus, juste ajouter un truc qui dit que si le mot de passe ou l'identifiant est mauvais, cela devra dire identifiant ou mot de passe incorrect, pour ne pas dire lequel des deux est faux. » → **pas de limite de tentatives**, **même message** dans les deux cas |
| « Pourquoi ce `FAKE_HASH` ? C'est pour les tests ? » → le garder, le calculer au démarrage ou supprimer la protection ? (il servait à ce que la réponse prenne le même temps, que l'email existe ou non) | « Retire ce fake hash, je ne l'aime pas. » → **faux hash retiré**, avec son test et sa ligne de doc |

Demande suivante : « Si cela crée du dead code, retire-le aussi, et pas de régression. »

## Résumé

- **`POST /api/auth/login`** : 200 `{ token, user }` (token JWT valable 8 h, `user` sans `password_hash`),
  400 si email ou mot de passe manquant, 401 `Identifiant ou mot de passe incorrect` si l'email est inconnu
  ou le mot de passe faux, 500 si `JWT_SECRET` est absent.
- **Fichiers** : `controllers/auth.controller.ts`, `routes/auth.routes.ts`, `findByEmailWithPassword`
  dans `models/users.model.ts`, route branchée dans `app.ts`.
- **Logs** : login réussi logué avec l'utilisateur ; jamais le mot de passe ni le token.
- **Doc IA** : `api.md` (détail du login, codes, durée du token), `conventions.md` (structure du code).
- **Tests** : 14 nouveaux tests dans `tests/auth.routes.test.ts`.

## Vérifications (avant le commit)

| Vérification | Commande | Résultat |
|--------------|----------|----------|
| Tests unitaires du back | `cd server && npm test` | ✅ 69 / 69 tests passent (3 fichiers) |
| Typage du back | `cd server && npx tsc --noEmit` | ✅ aucune erreur |
| Code mort (variables, imports, paramètres, exports inutilisés) | `tsc --noUnusedLocals --noUnusedParameters` sur `src/` et `tests/` + recherche des exports | ✅ aucun |
| Build du front | `cd client && npm run build` | ✅ réussi (front non modifié) |
| Lint du front | `cd client && npm run lint` | ✅ aucune erreur |
| Serveur lancé en vrai (sans base) | `npx tsx src/index.ts` + `curl` | ✅ `/api/health` 200, `/api/users` sans token 401, login vide 400, logs écrits |

À faire ensuite : la base est vide et seul un admin connecté peut créer des comptes, il faudra créer le
premier admin à la main (`INSERT` SQL ou script).
