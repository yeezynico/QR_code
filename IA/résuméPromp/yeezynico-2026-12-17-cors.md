# CORS du back

- **Date :** 2026-12-17
- **Contexte :** après le merge des routes sessions, QR code et présences (PR #19) et du dossier réflexion (PR #20).
  Ordre prévu : CORS, puis Socket.io, puis mot de passe oublié.
- **Message de commit prévu :** `feat(back): ajoute le CORS`

## Demande initiale

« Pour les CORS, il faut les mettre au moins au minimum pour les tests en local, et après ça on fera les
Socket.io ; le mot de passe oublié, ça sera en 3. »

## Questions de l'IA et réponses de l'utilisateur

| Question | Réponse |
|----------|---------|
| Paquet `cors` ou middleware maison ? | **Paquet `cors`** (dépendance installée avec son accord) |

## Résumé

- **`server/src/app.ts`** : CORS avec le paquet `cors`. Seule l'origine du front est autorisée :
  `http://localhost:5173` par défaut, ou la variable `CORS_ORIGIN` (plusieurs adresses séparées par des virgules).
  Méthodes `GET`, `POST`, `PATCH`, `DELETE` ; en-têtes `Content-Type`, `Authorization` ; pas de cookies.
- **Dépendances** : `cors` et `@types/cors` dans `server/package.json`.
- **Doc IA** : section CORS dans `back/api.md`, `CORS_ORIGIN` dans `hebergement.md`, et correction de
  `back/docker.md` : après une nouvelle dépendance, il faut `docker compose up --build -V`.
- **Tests** : 7 nouveaux tests dans `server/tests/cors.test.ts`.

## Vérifications (avant le commit)

| Vérification | Commande | Résultat |
|--------------|----------|----------|
| Tests unitaires du back | `cd server && npm test` | ✅ 165 / 165 tests passent (8 fichiers) |
| Typage et code mort | `npx tsc --noEmit --noUnusedLocals --noUnusedParameters` | ✅ aucune erreur |
| Dans le vrai conteneur Docker | `docker compose up --build -V server` + `curl` | ✅ pré-requête `OPTIONS` depuis `localhost:5173` → 204 avec les en-têtes CORS ; autre origine → aucun en-tête |
