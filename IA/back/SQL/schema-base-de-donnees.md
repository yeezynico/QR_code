# Schéma de la base de données

> Modèle de données de l'application d'émargement.
> Les explications sont en français, **tous les noms (tables, champs, valeurs) sont en anglais**.
> Script de création : [`server/db/init.sql`](../../../server/db/init.sql), rejoué par le back à chaque démarrage
> pour créer les tables manquantes (voir [../docker.md](../docker.md#création-des-tables)).

## Vocabulaire

| Mot | Sens dans le projet |
|-----|---------------------|
| **Classe** (`classes`) | Un **groupe d'élèves**, comme « la classe de M. Martin » à l'école primaire. **Ce n'est pas une salle.** |
| **Session** (`sessions`) | Un cours donné à une date précise, de `start_at` à `end_at`. |
| **Émargement** (`attendances`) | La signature de présence d'un étudiant pour une session. |

Les salles ne sont pas gérées par l'application.

## Règles métier

- Trois rôles : `admin`, `teacher` (intervenant), `student`.
- Un **étudiant** appartient à **une seule classe**.
- Un **intervenant** donne plusieurs cours, toujours à **une seule classe**.
- Un étudiant ne peut signer **qu'une seule fois** par session.
- Le mot de passe n'est **jamais** stocké en clair : uniquement son hash.
- Supprimer un utilisateur supprime **en cascade** ses sessions (teacher) et ses présences (student).
  Supprimer une session supprime ses présences et ses QR codes (`ON DELETE CASCADE`).

## Diagramme

```mermaid
erDiagram
    classes ||--o{ users : "regroupe"
    classes ||--o{ sessions : "suit"
    users ||--o{ sessions : "donne (teacher)"
    sessions ||--o{ attendances : "contient"
    users ||--o{ attendances : "signe (student)"
    sessions ||--o{ qr_codes : "affiche"
    users ||--o{ password_reset_tokens : "demande"

    users {
        integer id PK
        text last_name
        text first_name
        text email UK
        text password_hash
        text role "admin | teacher | student"
        integer class_id FK "vide pour admin"
    }
    classes {
        integer id PK
        text name
    }
    sessions {
        integer id PK
        text subject
        integer teacher_id FK
        integer class_id FK
        datetime start_at
        datetime end_at
    }
    attendances {
        integer id PK
        integer session_id FK
        integer student_id FK
        text status "present | absent | late"
        datetime signed_at
    }
    qr_codes {
        integer id PK
        integer session_id FK
        text token UK
        datetime created_at
        datetime expires_at
    }
    password_reset_tokens {
        integer id PK
        integer user_id FK
        text token_hash UK
        datetime created_at
        datetime expires_at
        datetime used_at
    }
```

## Tables

### `users` : admin, intervenants et étudiants

| Champ | Type | Exemple | Remarque |
|-------|------|---------|----------|
| id | integer | 12 | clé primaire |
| last_name | text | Dupont | |
| first_name | text | Léa | |
| email | text | lea.dupont@mail.fr | unique |
| password_hash | text | `$2b$10$...` | jamais le mot de passe en clair |
| role | `admin` / `teacher` / `student` | student | |
| class_id | integer → `classes.id` | 3 | vide pour un admin, obligatoire pour teacher et student |

### `classes` : groupes d'élèves

| Champ | Type | Exemple | Remarque |
|-------|------|---------|----------|
| id | integer | 3 | clé primaire |
| name | text | B3 Dev | unique |

### `sessions` : un cours à une date précise

| Champ | Type | Exemple | Remarque |
|-------|------|---------|----------|
| id | integer | 45 | clé primaire |
| subject | text | React | |
| teacher_id | integer → `users.id` | M. Martin | utilisateur de rôle `teacher` |
| class_id | integer → `classes.id` | B3 Dev | garde l'historique juste si un intervenant change de classe |
| start_at | datetime | 2026-12-16 09:00 | |
| end_at | datetime | 2026-12-16 12:00 | après `start_at` |

### `attendances` : la feuille d'émargement

| Champ | Type | Exemple | Remarque |
|-------|------|---------|----------|
| id | integer | 900 | clé primaire |
| session_id | integer → `sessions.id` | 45 | |
| student_id | integer → `users.id` | 12 | utilisateur de rôle `student` |
| status | `present` / `absent` / `late` | present | `absent` = « pas signé », la valeur par défaut créée au lancement du QR code |
| signed_at | datetime | 2026-12-16 09:04 | vide si l'étudiant n'a pas signé |

Pas de colonne `signature` : l'étudiant signe avec un simple bouton « présent ».

Contrainte : `(session_id, student_id)` **unique**, pour qu'un étudiant ne puisse pas signer deux fois.

### `qr_codes` : codes affichés pendant une session

| Champ | Type | Remarque |
|-------|------|----------|
| id | integer | clé primaire |
| session_id | integer → `sessions.id` | |
| token | text | valeur aléatoire contenue dans le QR code, unique |
| created_at | datetime | date de création du code |
| expires_at | datetime | `created_at` + **5 minutes** |

Un QR code est valable **5 minutes**.

### `password_reset_tokens` : liens « mot de passe oublié »

| Champ | Type | Remarque |
|-------|------|----------|
| id | integer | clé primaire |
| user_id | integer → `users.id` | supprimé en cascade avec l'utilisateur |
| token_hash | text | **hash SHA-256** du jeton envoyé par email (jamais le jeton en clair), unique |
| created_at | datetime | date de la demande |
| expires_at | datetime | `created_at` + **30 minutes** |
| used_at | datetime | vide tant que le lien n'a pas servi |

Un lien ne sert qu'une fois. Voir [../emails.md](../emails.md).

## Qui fait quoi

Résumé ci-dessous. Le détail complet des droits (autorisé, interdit, à décider) est dans
[../droits-par-role.md](../droits-par-role.md).

| Rôle | Actions |
|------|---------|
| **admin** | CRUD des utilisateurs et des classes, consultation de toutes les présences |
| **teacher** | Création de ses sessions, affichage du QR code, suivi des présences |
| **student** | Scan du QR code, signature, consultation de son historique |

## Questions ouvertes

- [x] Choix de la base de données : **PostgreSQL**, hébergée sur **Supabase** (voir [../../hebergement.md](../../hebergement.md))
- [x] Où stocker les jetons de « mot de passe oublié » : table `password_reset_tokens` (décidé le 2026-12-17).
- [x] Durée du QR code : **5 minutes** (table `qr_codes`).
- [x] La signature : simple bouton « présent », pas de colonne `signature`.
