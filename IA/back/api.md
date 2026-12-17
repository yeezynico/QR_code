# API du back-end

> **Statut : proposition, à valider par l'équipe.** Liste des appels API que le front React fait au back
> Node.js + Express, avec ce que fait chacun.
> Qui a le droit d'appeler chaque route : [droits-par-role.md](droits-par-role.md).
> Règles à respecter : [../rules/regles-back.md](../rules/regles-back.md).

## Principe

- Le front appelle l'API avec `fetch`, le back répond en **JSON**.
- Toutes les routes commencent par `/api`, style **REST**, noms en anglais.
- Toutes les routes, sauf la connexion et le mot de passe oublié, demandent d'être connecté.
- Les mises à jour en direct passent par Socket.io, pas par l'API : voir [temps-reel.md](temps-reel.md)
  (événement `attendance:signed` quand un étudiant signe).

Exemple d'appel depuis React :

```js
const response = await fetch('/api/sessions/45/attendances');
const attendances = await response.json();
```

Légende de la colonne « Rôles » : `admin`, `teacher`, `student`. **à décider** : pas encore tranché,
ne pas implémenter.

## CORS

> **Statut : codé** (paquet `cors`, dans `server/src/middlewares/cors.ts`).

Le navigateur bloque un appel vers un autre domaine si le back ne l'autorise pas. Seul le front est autorisé.

| Variable d'environnement | Valeur | Par défaut |
|--------------------------|--------|------------|
| `CORS_ORIGIN` | Adresse(s) du front, séparées par des virgules (ex. `https://mon-front.vercel.app`) | `http://localhost:5173` (front Vite en local) |

- En local, le front passe par le **proxy de Vite** (`fetch('/api/...')`) : le navigateur ne voit qu'un seul domaine.
  Le CORS sert pour les appels directs vers `http://localhost:3000`, et en ligne (Vercel → Render).
- Méthodes autorisées : `GET`, `POST`, `PATCH`, `DELETE`. En-têtes autorisés : `Content-Type`, `Authorization`.
- Pas de cookies : le token JWT passe dans l'en-tête `Authorization`.
- Une autre origine ne reçoit aucun en-tête `Access-Control-Allow-Origin` : le navigateur bloque la réponse.
- Socket.io utilise la même règle et la même variable (`middlewares/cors.ts`, voir [temps-reel.md](temps-reel.md)).

## Santé du serveur

| Méthode | Route | À quoi elle sert | Rôles |
|---------|-------|------------------|-------|
| GET | `/api/health` | Vérifier que le back répond : renvoie `{ "status": "ok" }` | tous (non connecté) |

## Authentification

| Méthode | Route | À quoi elle sert | Rôles |
|---------|-------|------------------|-------|
| POST | `/api/auth/login` | Se connecter avec email et mot de passe | tous (non connecté) |
| POST | `/api/auth/logout` | Se déconnecter | tous |
| GET | `/api/auth/me` | Récupérer l'utilisateur connecté (nom, rôle, classe) | tous |
| POST | `/api/auth/forgot-password` | Demander un email pour réinitialiser son mot de passe ([emails.md](emails.md)) | tous (non connecté) |
| POST | `/api/auth/reset-password` | Choisir un nouveau mot de passe avec le jeton reçu par email | tous (non connecté) |

> **Statut : codé** (`login`, `logout`, `me`, `forgot-password`, `reset-password`).

- `POST /api/auth/logout` → 204. Avec un token JWT, le serveur ne garde rien : se déconnecter, c'est
  **supprimer le token côté front**. La route confirme la déconnexion et la logue. 401 sans token.
- `GET /api/auth/me` → 200 avec l'utilisateur connecté (sans `password_hash`). 401 sans token.

### Détail : mot de passe oublié

Déroulé complet et variables Mailtrap : [emails.md](emails.md).

`POST /api/auth/forgot-password` : `{ "email": "lea.dupont@mail.fr" }` →
**toujours** 200 `{ "message": "Si un compte existe avec cet email, un lien de réinitialisation vient d’être envoyé." }`,
que le compte existe ou non. 400 si `email` manque ou n'est pas un texte, ou pour un champ inconnu.

`POST /api/auth/reset-password` : `{ "token": "<jeton du lien>", "password": "nouveaumotdepasse" }`

| Code | Cas |
|------|-----|
| 200 | Mot de passe changé : `{ "message": "Mot de passe modifié : vous pouvez vous connecter." }` |
| 400 | `token` manquant ; mot de passe trop court (< 8) ou trop long (> 72 octets) ; champ inconnu ; `Lien de réinitialisation invalide ou expiré` (inconnu, expiré ou déjà utilisé) |
| 500 | Erreur du serveur |

- Le lien est valable **30 minutes** et ne sert **qu'une fois**. Après un changement, tous les autres liens de
  l'utilisateur sont invalidés.
- Ni le jeton ni le mot de passe ne sont écrits dans les logs.

Méthode d'authentification : **token JWT** (décidé le 2026-12-17).

- Le front envoie le token dans l'en-tête `Authorization: Bearer <token>` à chaque appel.
- Le token est signé en HS256 avec la variable d'environnement `JWT_SECRET` ; il contient l'id de
  l'utilisateur dans `sub`. Il est créé par `POST /api/auth/login` et valable **8 heures**.
- Le middleware `requireAuth` (`server/src/middlewares/auth.ts`) vérifie le token puis relit l'utilisateur
  en base : un compte supprimé ou un rôle modifié est pris en compte tout de suite.

### Détail : se connecter (`POST /api/auth/login`)

> **Statut : codé** (`server/src/routes/auth.routes.ts`, `server/src/controllers/auth.controller.ts`).

Requête :

```json
{ "email": "lea.dupont@mail.fr", "password": "motdepasse" }
```

Réponse 200 :

```json
{
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "user": { "id": 12, "last_name": "Dupont", "first_name": "Léa", "email": "lea.dupont@mail.fr", "role": "student", "class_id": 3 }
}
```

Le front garde le `token` et l'envoie ensuite dans `Authorization: Bearer <token>`.

| Code | Cas |
|------|-----|
| 200 | Connexion réussie : `{ token, user }` |
| 400 | `email` ou `password` manquant ou vide |
| 401 | Email inconnu **ou** mauvais mot de passe : toujours le même message `Identifiant ou mot de passe incorrect`, pour ne pas dire lequel des deux est faux |
| 500 | Erreur du serveur (ex. `JWT_SECRET` absent) |

- L'email est comparé en minuscules et sans espaces autour.
- `password_hash` n'est jamais renvoyé ; le mot de passe et le token ne sont jamais écrits dans les logs.
- Pas de limite du nombre de tentatives (décidé le 2026-12-17).

## Utilisateurs (`users`)

> **Statut : codé** (`server/src/routes/users.routes.ts`), sauf `PATCH /api/users/me` (à décider).

| Méthode | Route | À quoi elle sert | Rôles |
|---------|-------|------------------|-------|
| GET | `/api/users` | Lister les utilisateurs | `admin` (tous), `teacher` (les étudiants de sa classe) |
| GET | `/api/users/:id` | Voir un utilisateur | `admin` |
| POST | `/api/users` | Créer un utilisateur (admin, intervenant ou étudiant) | `admin` |
| PATCH | `/api/users/:id` | Modifier un utilisateur, ou l'affecter à une classe (`class_id`) | `admin` |
| DELETE | `/api/users/:id` | Supprimer un utilisateur | `admin` |
| PATCH | `/api/users/me` | Modifier son propre profil ou mot de passe | **à décider** |
| GET | `/api/users/me/attendances` | Voir son historique de présences (voir [Présences](#présences-attendances)) | `student` |

- **Supprimer** un compte : un admin peut supprimer n'importe quel compte, quel que soit son rôle
  (admin compris). Ses sessions et présences sont supprimées **en cascade** (voir `server/db/init.sql`).
- **Créer** un admin (ou passer un utilisateur en admin) : **à décider**. En attendant, le back répond 403.
- Champs acceptés en POST et PATCH : `last_name`, `first_name`, `email`, `password`, `role`, `class_id`.
  Tout autre champ (ex. `password_hash`) → 400. L'email est enregistré en minuscules.
- Mot de passe : **8 caractères minimum** (et 72 octets maximum, limite de bcrypt). Il est hashé avec bcrypt.
- `password_hash` n'est jamais renvoyé.

Codes de réponse :

| Route | Succès | Erreurs possibles |
|-------|--------|-------------------|
| `GET /api/users` | 200 (liste) | 401, 403 (student), 500 |
| `GET /api/users/:id` | 200 (utilisateur) | 400 (id invalide), 401, 403 (non admin), 404, 500 |
| `POST /api/users` | 201 (utilisateur créé) | 400 (champ manquant ou invalide, classe inexistante), 401, 403 (non admin, ou création d'un admin), 409 (email déjà utilisé), 500 |
| `PATCH /api/users/:id` | 200 (utilisateur modifié) | 400 (id ou champ invalide, aucun champ, rôle et classe incohérents), 401, 403 (non admin, ou passage en admin), 404, 409 (email déjà utilisé), 500 |
| `DELETE /api/users/:id` | 204 (pas de contenu) | 400 (id invalide), 401, 403 (non admin), 404, 500 |

## Classes (`classes`)

> **Statut : codé** (`server/src/routes/classes.routes.ts`).

| Méthode | Route | À quoi elle sert | Rôles |
|---------|-------|------------------|-------|
| GET | `/api/classes` | Lister les classes | `admin` |
| GET | `/api/classes/:id` | Voir une classe | `admin`, `teacher` et `student` (leur classe uniquement) |
| POST | `/api/classes` | Créer une classe | `admin` |
| PATCH | `/api/classes/:id` | Modifier une classe | `admin` |
| DELETE | `/api/classes/:id` | Supprimer une classe | `admin` |

Corps de POST et PATCH : `{ "name": "B3 Dev" }`.

| Route | Succès | Erreurs possibles |
|-------|--------|-------------------|
| `GET /api/classes` | 200 | 401, 403 |
| `GET /api/classes/:id` | 200 | 400, 401, 403 (pas sa classe), 404 |
| `POST /api/classes` | 201 | 400 (nom vide, champ inconnu), 401, 403, 409 (nom déjà pris) |
| `PATCH /api/classes/:id` | 200 | 400, 401, 403, 404, 409 (nom déjà pris) |
| `DELETE /api/classes/:id` | 204 | 400, 401, 403, 404, 409 (la classe contient encore des utilisateurs ou des sessions) |

Une classe qui contient encore des utilisateurs ou des sessions n'est **pas** supprimée (409) :
il faut d'abord les déplacer ou les supprimer. Rien n'est supprimé en cascade.

## Sessions (`sessions`)

> **Statut : codé** (`server/src/routes/sessions.routes.ts`, `server/src/controllers/sessions.controller.ts`).

| Méthode | Route | À quoi elle sert | Rôles |
|---------|-------|------------------|-------|
| GET | `/api/sessions` | Lister les sessions | `admin` (toutes), `teacher` (les siennes), `student` (celles de sa classe) |
| GET | `/api/sessions/:id` | Voir une session | `admin`, `teacher` (les siennes) |
| POST | `/api/sessions` | Créer une session | `teacher` (pour sa classe) |
| PATCH | `/api/sessions/:id` | Modifier une session | `teacher` (les siennes) |
| DELETE | `/api/sessions/:id` | Supprimer une session | `teacher` (les siennes) |

- L'admin **ne crée, ne modifie et ne supprime jamais** une session (décidé le 2026-12-17) : 403.
- Champs acceptés en POST et PATCH : `subject`, `start_at`, `end_at` (dates ISO, ex. `"2026-12-16T09:00:00Z"`).
  `teacher_id` et `class_id` viennent de l'intervenant connecté : les envoyer → 400.
- `end_at` doit être après `start_at`. En PATCH, seuls les champs envoyés changent.
- Supprimer une session supprime ses présences et ses QR codes (cascade).

Exemple de requête `POST /api/sessions` :

```json
{ "subject": "React", "start_at": "2026-12-16T09:00:00Z", "end_at": "2026-12-16T12:00:00Z" }
```

| Route | Succès | Erreurs possibles |
|-------|--------|-------------------|
| `GET /api/sessions` | 200 (liste) | 401, 500 |
| `GET /api/sessions/:id` | 200 (session) | 400 (id invalide), 401, 403 (student, ou session d'un autre intervenant), 404, 500 |
| `POST /api/sessions` | 201 (session créée) | 400 (champ manquant, invalide ou non autorisé), 401, 403 (admin, student), 500 |
| `PATCH /api/sessions/:id` | 200 (session modifiée) | 400, 401, 403 (admin, student, ou session d'un autre intervenant), 404, 500 |
| `DELETE /api/sessions/:id` | 204 (pas de contenu) | 400, 401, 403 (admin, student, ou session d'un autre intervenant), 404, 500 |

## QR code (`qr_codes`)

| Méthode | Route | À quoi elle sert | Rôles |
|---------|-------|------------------|-------|
| GET | `/api/sessions/:id/qr-code` | Lancer le QR code de la session et récupérer le code à afficher | `teacher` (ses sessions) |

> **Statut : codé** (`server/src/controllers/qr-codes.controller.ts`).

Réponse 200 :

```json
{ "session_id": 45, "token": "Vx3k...", "expires_at": "2026-12-16T09:05:00.000Z" }
```

- Le QR code est valable **5 minutes**. Tant qu'il est valide, la route renvoie le même ; ensuite elle en crée
  un nouveau. Le front rappelle donc la route avant `expires_at` pour afficher le code suivant.
- Le `token` est une valeur aléatoire de 32 octets (`crypto.randomBytes`), en base64url.
- **Lancer le QR code met chaque étudiant de la classe en « pas signé »** (`status = 'absent'`, `signed_at` vide).
  Les étudiants qui ont déjà une ligne ne sont pas touchés.
- Le front transforme le `token` reçu en image de QR code.

| Code | Cas |
|------|-----|
| 200 | QR code valide : `{ session_id, token, expires_at }` |
| 400 | id invalide |
| 401 | Non connecté |
| 403 | Admin, student, ou session d'un autre intervenant |
| 404 | Session introuvable |

## Présences (`attendances`)

| Méthode | Route | À quoi elle sert | Rôles |
|---------|-------|------------------|-------|
| POST | `/api/attendances` | Signer sa présence après avoir scanné le QR code | `student` |
| GET | `/api/sessions/:id/attendances` | Voir la feuille d'émargement d'une session | `admin`, `teacher` (ses sessions) |
| GET | `/api/users/me/attendances` | Voir son historique de présences (signé ou pas signé) | `student` (les siennes uniquement) |
| PATCH | `/api/attendances/:id` | Corriger une présence (oubli, absence justifiée) | **à décider** |
| GET | `/api/sessions/:id/attendances/export` | Exporter la feuille d'émargement (PDF, CSV) | **à décider** |

> **Statut : codé** (`server/src/routes/attendances.routes.ts`, `server/src/controllers/attendances.controller.ts`),
> sauf `PATCH /api/attendances/:id` et l'export (à décider).

Statut d'une présence (décidé le 2026-12-17) : **« pas signé » par défaut**. Il est créé quand l'intervenant lance
le QR code, et stocké en base avec `status = 'absent'` et `signed_at` vide. Quand l'étudiant signe, sa ligne passe
à `status = 'present'` avec l'heure de signature.

- **Feuille d'émargement** : visible seulement par l'admin (toutes les sessions) et l'intervenant (ses sessions).
  Chaque ligne contient la présence et le nom de l'étudiant (`last_name`, `first_name`).
- **Historique** : un étudiant ne voit que **ses propres** présences, avec la session (`subject`, `start_at`, `end_at`).
  Il ne voit jamais si un autre étudiant a signé.

### Détail : signer sa présence

C'est l'appel principal de l'application.

```
L'intervenant affiche le QR code  ──▶  l'étudiant le scanne  ──▶  POST /api/attendances
```

Requête :

```json
{ "token": "valeur-lue-dans-le-qr-code" }
```

Le back vérifie, dans l'ordre :
1. l'utilisateur est connecté et a le rôle `student` ;
2. le `token` existe et n'a pas expiré ;
3. la session du QR code est celle de la classe de l'étudiant ;
4. l'étudiant n'a pas déjà signé pour cette session.

Réponses :

| Code | Cas |
|------|-----|
| 201 | Présence enregistrée |
| 400 | Requête mal formée (pas de `token`) |
| 401 | Utilisateur non connecté |
| 403 | Mauvais rôle, ou session d'une autre classe |
| 404 | QR code inconnu ou expiré |
| 409 | L'étudiant a déjà signé |

Si l'étudiant n'a pas encore de ligne (ajouté à la classe après le lancement du QR code), elle est créée
directement en `present`.

Signer en dehors de l'horaire de la session : **à décider**
(voir [droits-par-role.md](droits-par-role.md)). Aujourd'hui, seule l'expiration du QR code (5 minutes) est vérifiée.

## Format des erreurs

Toutes les erreurs ont le même format (décidé le 2026-12-17) :

```json
{ "error": "message lisible" }
```

| Code | Sens |
|------|------|
| 200 | OK |
| 201 | Ressource créée |
| 204 | OK, pas de contenu (suppression) |
| 400 | Requête mal formée : champ manquant ou invalide, JSON invalide |
| 401 | Non connecté : token absent, invalide ou expiré |
| 403 | Connecté, mais le rôle n'a pas le droit ([droits-par-role.md](droits-par-role.md)) |
| 404 | Ressource ou route introuvable |
| 409 | Conflit (ex. email déjà utilisé) |
| 500 | Erreur interne du serveur (le détail est dans les logs, jamais dans la réponse) |

## Logs

Le middleware `server/src/middlewares/logger.ts` écrit **une ligne par requête**, à la fin de la réponse :

```
[2026-12-17T10:00:00.000Z] INFO  POST /api/users 201 12ms user=1(admin)
[2026-12-17T10:00:01.000Z] WARN  GET /api/users 403 3ms user=7(student) - Accès refusé : rôle student non autorisé
[2026-12-17T10:00:02.000Z] ERROR GET /api/users 500 5ms user=1(admin) - Erreur interne du serveur
```

- Niveau selon le code : 2xx → `INFO` (`console.log`), 4xx → `WARN` (`console.warn`), 5xx → `ERROR` (`console.error`).
- Pour une erreur, le motif (le même que dans `{ "error": ... }`) est ajouté en fin de ligne.
  Pour une 500, le détail de l'erreur (pile d'appels) est aussi écrit, mais jamais renvoyé au front.
- Le corps de la requête n'est **jamais** écrit : il peut contenir un mot de passe.
- Voir les logs en local : `docker compose logs -f server`.

## Questions ouvertes

- [x] Authentification : **token JWT**.
- [ ] Les routes marquées **à décider** ci-dessus (elles suivent les questions ouvertes de [droits-par-role.md](droits-par-role.md)).
- [x] Format des erreurs renvoyées : `{ "error": "message" }`.
