# API du back-end

> **Statut : proposition, à valider par l'équipe.** Liste des appels API que le front React fait au back
> Node.js + Express, avec ce que fait chacun.
> Qui a le droit d'appeler chaque route : [droits-par-role.md](droits-par-role.md).
> Règles à respecter : [../rules/regles-back.md](../rules/regles-back.md).

## Principe

- Le front appelle l'API avec `fetch`, le back répond en **JSON**.
- Toutes les routes commencent par `/api`, style **REST**, noms en anglais.
- Toutes les routes, sauf la connexion et le mot de passe oublié, demandent d'être connecté.
- Les mises à jour en direct passent par Socket.io, pas par l'API : voir [temps-reel.md](temps-reel.md).

Exemple d'appel depuis React :

```js
const response = await fetch('/api/sessions/45/attendances');
const attendances = await response.json();
```

Légende de la colonne « Rôles » : `admin`, `teacher`, `student`. **à décider** : pas encore tranché,
ne pas implémenter.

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

Méthode d'authentification (token JWT ou cookie de session) : _à décider_.

## Utilisateurs (`users`)

| Méthode | Route | À quoi elle sert | Rôles |
|---------|-------|------------------|-------|
| GET | `/api/users` | Lister les utilisateurs | `admin` (tous), `teacher` (les étudiants de sa classe) |
| GET | `/api/users/:id` | Voir un utilisateur | `admin` |
| POST | `/api/users` | Créer un utilisateur (admin, intervenant ou étudiant) | `admin` |
| PATCH | `/api/users/:id` | Modifier un utilisateur, ou l'affecter à une classe (`class_id`) | `admin` |
| DELETE | `/api/users/:id` | Supprimer un utilisateur | `admin` |
| PATCH | `/api/users/me` | Modifier son propre profil ou mot de passe | **à décider** |

Créer ou supprimer un autre admin : **à décider**.

## Classes (`classes`)

| Méthode | Route | À quoi elle sert | Rôles |
|---------|-------|------------------|-------|
| GET | `/api/classes` | Lister les classes | `admin` |
| GET | `/api/classes/:id` | Voir une classe | `admin`, `teacher` et `student` (leur classe uniquement) |
| POST | `/api/classes` | Créer une classe | `admin` |
| PATCH | `/api/classes/:id` | Modifier une classe | `admin` |
| DELETE | `/api/classes/:id` | Supprimer une classe | `admin` |

## Sessions (`sessions`)

| Méthode | Route | À quoi elle sert | Rôles |
|---------|-------|------------------|-------|
| GET | `/api/sessions` | Lister les sessions | `admin` (toutes), `teacher` (les siennes), `student` **à décider** |
| GET | `/api/sessions/:id` | Voir une session | `admin`, `teacher` (les siennes) |
| POST | `/api/sessions` | Créer une session | `teacher` (pour sa classe), `admin` **à décider** |
| PATCH | `/api/sessions/:id` | Modifier une session | `teacher` (les siennes), `admin` **à décider** |
| DELETE | `/api/sessions/:id` | Supprimer une session | `teacher` (les siennes), `admin` **à décider** |

## QR code (`qr_codes`)

| Méthode | Route | À quoi elle sert | Rôles |
|---------|-------|------------------|-------|
| GET | `/api/sessions/:id/qr-code` | Récupérer le code à afficher en QR code pendant la session | `teacher` (ses sessions) |

Le front transforme le `token` reçu en image de QR code. Si le QR code change toutes les X secondes,
le front rappelle cette route régulièrement (voir les questions ouvertes du
[schéma](SQL/schema-base-de-donnees.md)).

## Présences (`attendances`)

| Méthode | Route | À quoi elle sert | Rôles |
|---------|-------|------------------|-------|
| POST | `/api/attendances` | Signer sa présence après avoir scanné le QR code | `student` |
| GET | `/api/sessions/:id/attendances` | Voir la feuille d'émargement d'une session | `admin`, `teacher` (ses sessions) |
| GET | `/api/users/me/attendances` | Voir son historique de présences | `student` |
| PATCH | `/api/attendances/:id` | Corriger une présence (oubli, absence justifiée) | **à décider** |
| GET | `/api/sessions/:id/attendances/export` | Exporter la feuille d'émargement (PDF, CSV) | **à décider** |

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

Signer en dehors de l'horaire de la session : **à décider**
(voir [droits-par-role.md](droits-par-role.md)).

## Questions ouvertes

- [ ] Authentification : token JWT ou cookie de session ?
- [ ] Les routes marquées **à décider** ci-dessus (elles suivent les questions ouvertes de [droits-par-role.md](droits-par-role.md)).
- [ ] Format des erreurs renvoyées (ex. `{ "error": "message" }`) ?
