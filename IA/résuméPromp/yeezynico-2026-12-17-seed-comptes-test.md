# Seed des comptes de test

- **Date :** 2026-12-17
- **Contexte :** pouvoir se connecter en local : la base est vide et seul un admin connecté peut créer des comptes
- **Message de commit prévu :** `feat(back): ajoute une seed`

## Demande de l'utilisateur (reformulée pour cette feature)

« Crée un script de seed dans le backend qui ajoute un premier admin (identifiant `admin@test.fr`, mot de passe
`12345678`) et un utilisateur de test (identifiant `test@test.fr`, mot de passe `12345678`), pour pouvoir se
connecter en local. »

## Demande d'origine

« Fais le script pour créer le premier admin et un user test et mdp 12345678 et le admin aura admin et
12345678. » Puis, une feature par branche : « Si j'ai créé la route et back classes, je fais une branche
pour ça avec les fichiers dédiés. »

## Décision de l'utilisateur

D'abord prévus avec les identifiants `admin` et `test`, mais ce ne sont pas des emails valides : le login
marchait, mais l'API refusait ensuite de modifier ces comptes (400 « email invalide »). L'utilisateur a choisi
de passer à **`admin@test.fr`** et **`test@test.fr`** (mot de passe inchangé : `12345678`).

## Résumé

- `server/db/seed.ts` : crée la classe « Classe test », l'admin `admin@test.fr` et l'étudiant `test@test.fr`
  (mot de passe `12345678` hashé avec bcrypt). Relançable sans doublon ; refusé si `NODE_ENV=production`.
- `server/package.json` : commande `npm run seed` (en local : `docker compose exec server npm run seed`).
- `IA/back/docker.md` : section « Comptes de test (seed) » ; `IA/back/index.md` et `conventions.md` : liens.

## Vérifications

- Seed lancée deux fois sur une vraie base PostgreSQL (tables créées par `init.sql`) : 2 comptes, pas de
  doublon, connexion `admin@test.fr` et `test@test.fr` réussie, et l'admin peut être modifié par `PATCH /api/users/:id` avec `POST /api/auth/login`.
- `npm test` : tous les tests passent ; typage OK.
