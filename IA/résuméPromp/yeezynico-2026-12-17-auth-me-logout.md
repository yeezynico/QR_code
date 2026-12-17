# Routes « me » et « logout »

- **Date :** 2026-12-17
- **Contexte :** compléter l'authentification après la route de login (PR #14)
- **Message de commit prévu :** `feat(back): ajoute les routes logout et me`

## Demande de l'utilisateur (reformulée pour cette feature)

« Ajoute la route qui renvoie l'utilisateur connecté (`GET /api/auth/me`) et la route de déconnexion
(`POST /api/auth/logout`), avec leurs tests. »

## Demande d'origine

« Crée les routes qui manquent », puis une feature par branche avec ses fichiers dédiés.

## Résumé

- `GET /api/auth/me` : 200 avec l'utilisateur connecté (sans `password_hash`), 401 sans token.
- `POST /api/auth/logout` : 204, 401 sans token. Avec un token JWT, le serveur ne garde rien :
  se déconnecter, c'est supprimer le token côté front ; la route confirme et logue la déconnexion.
- `forgot-password` et `reset-password` ne sont pas codées (table des jetons et envoi d'emails manquants).
- Fichiers : `auth.controller.ts`, `auth.routes.ts`, `tests/auth.routes.test.ts` ; doc `api.md` et `conventions.md`.

## Vérifications

- `npm test` : tous les tests passent (4 nouveaux) ; typage OK ; pas de code mort.
