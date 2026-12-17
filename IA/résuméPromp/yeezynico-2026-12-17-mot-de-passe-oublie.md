# Mot de passe oublié (Mailtrap) et création automatique des tables

- **Date :** 2026-12-17
- **Contexte :** après le merge de Socket.io (PR #22). Troisième étape prévue : CORS, Socket.io, mot de passe oublié.
- **Message de commit prévu :** `feat(back): ajoute le mot de passe oublié et la création des tables`

## Demande initiale

« Passons au mot de passe oublié. »

Puis, après le constat que la base de dev locale n'avait aucune table : « Si je n'ai pas de volume ou autre,
fais en sorte de tout avoir, ou pas possible ? », et : « Ne fais qu'un seul commit » (tout dans un seul commit).

## Questions de l'IA et réponses de l'utilisateur

| Question | Réponse |
|----------|---------|
| Durée de validité du lien reçu par email ? | **30 minutes** |
| Où stocker les jetons de réinitialisation ? | **Nouvelle table** `password_reset_tokens` |
| Nodemailer ou paquet Mailtrap pour l'envoi ? | **Paquet officiel `mailtrap`** (dépendance installée avec son accord) |
| Au démarrage : créer les tables manquantes ? créer aussi les comptes de test ? | **Créer les tables manquantes** seulement (la seed reste manuelle) |
| Un seul commit : tout ensemble, ou seulement le mot de passe oublié ? | **Tout dans un seul commit** |

## Résumé

- **Routes** : `POST /api/auth/forgot-password` (toujours 200, même message, que le compte existe ou non ;
  email avec un lien valable 30 min) et `POST /api/auth/reset-password` (mot de passe vérifié avant le jeton,
  lien utilisable une seule fois, autres liens invalidés).
- **Base** : table `password_reset_tokens` dans `init.sql` (hash SHA-256 du jeton, jamais le jeton en clair).
- **Code** : `src/mail.ts` (Mailtrap, sandbox en local), `models/password-resets.model.ts`, `findByEmail` et
  `updatePassword` dans `users.model.ts`, `checkPassword` partagé dans `users.controller.ts`.
- **Docker** : variables Mailtrap et `FRONT_URL` passées au conteneur `server`.
- **Création automatique des tables** : `init.sql` en `IF NOT EXISTS` partout, joué par le back à chaque démarrage
  (`src/models/schema.ts`, `src/index.ts`, 10 essais si la base n'est pas prête). Rien n'est effacé ; une colonne
  ajoutée à une table existante demande un `ALTER TABLE` ou `docker compose down -v`.
- **Doc IA** : `emails.md`, `api.md`, `SQL/schema-base-de-donnees.md`, `docker.md`, `conventions.md`, `hebergement.md`.

## Vérifications (avant le commit)

| Vérification | Résultat |
|--------------|----------|
| Tests unitaires (`npm test`) | ✅ 230 / 230 ; typage et code mort (`tsc`) OK |
| Vrai Docker, base de dev de l’utilisateur | ✅ `password_reset_tokens` ajoutée toute seule au démarrage, sans rien effacer |
| Les tests détectent un bug | ✅ bugs volontaires détectés (compte révélé, jeton en clair, jeton brûlé par un mauvais mot de passe, `DROP` ou `CREATE TABLE` sans `IF NOT EXISTS` dans `init.sql`), code restauré |
| Vraie base jetable : mot de passe oublié | ✅ jeton haché 30 min, lien unique, expiré refusé, 5 essais simultanés → 1 seul succès, cascade |
| Vraie base jetable : tables automatiques | ✅ base vide → tables créées ; redémarrages → données gardées ; table supprimée → recréée ; back lancé avant la base → réessaie |
| Logs | ✅ aucun jeton, mot de passe ni secret |
| Envoi réel d'un email Mailtrap | ⚠️ non testé : pas de clé Mailtrap |
