# Index back-end

> **Point d'entrée du back.** À lire avant toute tâche sur le serveur, l'API ou la base de données,
> puis ouvrir **seulement** les fichiers utiles à la tâche.

## Le back en bref

Le back-end est écrit en **Node.js + Express**.

- **Node.js** fait tourner le JavaScript côté serveur.
- **Express** est un framework léger posé sur Node.js. Il simplifie la lecture des requêtes HTTP
  (routes, paramètres, corps JSON, en-têtes) et l'écriture des réponses.

## Le rôle du back : répondre aux appels API du front

Le front **React** ne parle jamais directement à la base de données. Il passe toujours par l'**API** du back,
avec des appels `fetch` :

```
React (navigateur)  ──fetch──▶  API Express  ──▶  logique métier  ──▶  base de données
                    ◀──JSON───               ◀──                 ◀──
```

Pour chaque appel, le back :
1. reçoit la requête (`POST /api/attendances`, par exemple) ;
2. vérifie que l'utilisateur est connecté et que son rôle l'autorise ([droits-par-role.md](droits-par-role.md)) ;
3. applique la logique métier (QR code valide ? étudiant de la bonne classe ? pas déjà signé ?) ;
4. lit ou écrit en base ;
5. renvoie une réponse en **JSON**.

La liste des appels API et ce que fait chacun est dans [api.md](api.md).

En plus des appels API, le back :
- envoie des informations **en temps réel** au front avec **Socket.io** ([temps-reel.md](temps-reel.md)) ;
- envoie des **emails** avec **Mailtrap** ([emails.md](emails.md)).

Le back est hébergé sur **Render**, la base PostgreSQL sur **Supabase** ([../hebergement.md](../hebergement.md)).

## Où trouver quoi

| Si la tâche concerne…                              | Lire                                                     |
|----------------------------------------------------|----------------------------------------------------------|
| **Règles obligatoires du back (à lire en premier)** | [../rules/regles-back.md](../rules/regles-back.md)      |
| La liste des API et ce qu'elles font               | [api.md](api.md)                                         |
| La structure du code (routes, middlewares, controllers, models, tests), où ranger un fichier | [conventions.md](conventions.md) |
| Ce que chaque rôle a le droit de faire             | [droits-par-role.md](droits-par-role.md)                 |
| Les tables, les champs, les liens entre données    | [SQL/schema-base-de-donnees.md](SQL/schema-base-de-donnees.md) |
| Le temps réel (Socket.io)                          | [temps-reel.md](temps-reel.md)                           |
| L'envoi d'emails (Mailtrap, mot de passe oublié)   | [emails.md](emails.md)                                   |
| Docker : où il est, à quoi il sert                 | [docker.md](docker.md)                                   |
| Les comptes de test (seed : admin@test.fr / test@test.fr, mot de passe 12345678) | [docker.md](docker.md#comptes-de-test-seed) |
| L'hébergement (Render, Supabase, Vercel)           | [../hebergement.md](../hebergement.md)                   |
| Écrire un test unitaire du back                    | [../skills/tests-unitaires/SKILL.md](../skills/tests-unitaires/SKILL.md), puis [../test/tests-unitaires.md](../test/tests-unitaires.md) |
| Les règles générales du projet                     | [../rules/regles-generales.md](../rules/regles-generales.md) |

**Exemple :** pour « ajoute la route qui permet à un étudiant de signer », lire
`../rules/regles-back.md`, puis `api.md` (la route), `droits-par-role.md` (qui a le droit)
et `SQL/schema-base-de-donnees.md` (la table `attendances`).

## Organisation du dossier

```
back/
├── index.md                 ← vous êtes ici
├── api.md                   liste des appels API
├── conventions.md           arborescence et conventions du code back
├── droits-par-role.md       droits de chaque rôle
├── temps-reel.md            Socket.io
├── emails.md                envoi d'emails (Mailtrap)
├── docker.md                Docker : emplacement et rôle
└── SQL/
    └── schema-base-de-donnees.md
```

## Mettre l'index à jour

Si vous ajoutez un fichier dans `back/`, ajoutez une ligne dans le tableau « Où trouver quoi ».
