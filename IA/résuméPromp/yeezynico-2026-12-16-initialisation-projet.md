# Initialisation du projet

- **Date :** 2026-12-16
- **Contexte :** mise en place du projet (client, server, Docker), sans code métier
- **Message de commit prévu :** `chore: initialise le projet (client, server, Docker)`

## Demande initiale

Créer le squelette du front et du back et le Docker pour lancer le projet en local, déplacer
`résuméPromp/` dans `IA/`, ne commiter aucun fichier `.env*` ni `node_modules`, puis regrouper le tout
dans un seul commit et une seule PR « initialisation du projet ».

## Résumé

- `server/` : Express + TypeScript, route `GET /api/health` (documentée dans `IA/back/api.md`).
- `client/` : React + TypeScript avec Vite, proxy `/api` vers le back.
- `docker-compose.yml` : conteneurs `client` (5173), `server` (3000) et `db` (PostgreSQL 17), Node 26.
- `.gitignore` : `.env*`, `node_modules/`, `dist/`, clés. Règle 7 mise à jour : aucun `.env*` commité.
- `résuméPromp/` déplacé dans `IA/`, chemins mis à jour dans les règles, l'index et l'organisation.

L'utilisateur a testé la page React, la route `/api/health` et la base PostgreSQL : tout fonctionne.
