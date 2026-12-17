# Création de la base de données

- **Date :** 2026-12-17
- **Contexte :** début du back-end, création des tables PostgreSQL d'après le schéma documenté
- **Message de commit prévu :** `feat(back): crée les tables de la base de données`

## Demande initiale

« J'aimerais commencer le backend, donc il y a toute une archi pour cela, j'aimerais créer la BDD. »
Puis : « Il faudrait faire la BDD au complet par rapport au fichier backend SQL dans IA, fais un résumé
de ce que je t'ai demandé. »

## Décisions de l'utilisateur

- Création des tables : **script SQL** exécuté par le conteneur Docker `db` (pas d'ORM, pas d'outil de migration).
- QR code : valable **5 minutes** (table `qr_codes` avec `expires_at`).
- Signature : simple **bouton « présent »**, pas de colonne `signature`.
- Table des jetons « mot de passe oublié » : **plus tard**.

## Résumé

- `server/db/init.sql` : crée les 5 tables de `IA/back/SQL/schema-base-de-donnees.md`
  (`classes`, `users`, `sessions`, `attendances`, `qr_codes`), avec les contraintes (rôles, statuts,
  `(session_id, student_id)` unique, `class_id` vide seulement pour un admin, fin de session après le début)
  et des index sur les clés étrangères.
- `docker-compose.yml` : le script est exécuté au premier lancement de la base (base vide).
- `IA/back/SQL/schema-base-de-donnees.md` : QR code de 5 minutes, pas de signature, questions ouvertes cochées.
- `IA/back/docker.md` : section « Création des tables » (`docker compose down -v` pour rejouer le script).
- `IA/back/conventions.md` : ajout de `db/init.sql` dans l'arborescence.

Script non testé par l'IA (Docker indisponible dans son terminal) : à vérifier avec `docker compose up`.
