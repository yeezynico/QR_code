# Docker

> **Statut : créé.** `docker-compose.yml` à la racine, un `Dockerfile` dans `client/` et dans `server/`.

## À quoi il sert

Docker permet de lancer l'application **de la même façon sur toutes les machines** :

- tout le monde a les mêmes versions (Node.js, base de données…), donc fini le « ça marche chez moi » ;
- un nouveau membre de l'équipe lance le projet avec une seule commande, sans rien installer à la main
  à part Docker ;
- la base de données tourne dans un conteneur : pas besoin de l'installer sur son ordinateur ;
- l'environnement de développement est proche de celui de production.

## Où il sera

Le fichier `docker-compose.yml` sera à la **racine du projet**, et chaque partie aura son `Dockerfile` :

```
QR_code/
├── docker-compose.yml   lance les conteneurs du projet
├── .env                 variables d'environnement en local (jamais commité)
├── client/
│   └── Dockerfile       conteneur du front React
├── server/
│   └── Dockerfile       conteneur du back Node.js + Express
└── IA/                  documentation
```

En local, la base de données est un **PostgreSQL dans Docker** : même moteur que Supabase,
ce qui permet de passer en ligne plus tard en changeant seulement le `.env` (voir [../hebergement.md](../hebergement.md)).

## Ce qu'il lancera

Une seule commande, `docker compose up`, lance **tout le projet** :

| Conteneur | Contenu | Adresse |
|-----------|---------|---------|
| `client` | Front React + TypeScript | http://localhost:5173 |
| `server` | Back Node.js + Express | http://localhost:3000 |
| `db` | PostgreSQL | port 5432 |

- Les `Dockerfile` utilisent **Node.js 26** (LTS).
- Si PostgreSQL est installé sur le PC, l'arrêter avant (`sudo service postgresql stop`) : il utilise aussi le port 5432.

## Commandes

Première fois : créer un fichier `.env` à la racine du projet avec ces variables, en choisissant un mot de passe.
Aucun fichier `.env*` n'est commité (règle 7 de [../rules/regles-generales.md](../rules/regles-generales.md)).

```
POSTGRES_USER=qrcode
POSTGRES_PASSWORD=<à choisir>
POSTGRES_DB=qrcode
JWT_SECRET=<longue chaîne aléatoire, ex. : openssl rand -hex 32>

# Facultatif : envoi des emails « mot de passe oublié » (voir emails.md)
MAILTRAP_API_KEY=<clé API Mailtrap>
MAILTRAP_SANDBOX_ID=<id de la boîte de test Mailtrap>
```

| Commande | Ce qu'elle fait |
|----------|-----------------|
| `docker compose up` | Lance tout le projet (ajouter `-d` pour libérer le terminal) |
| `docker compose up --build -V` | Relance en reconstruisant les images, **après un changement de `package.json`** (nouvelle dépendance) ou de `Dockerfile`. Le `-V` est obligatoire : sans lui, le conteneur garde ses anciens `node_modules` et plante (`Cannot find package`) |
| `docker compose down` | Arrête et supprime les conteneurs (les données de la base sont gardées) |
| `docker compose ps` | Liste les conteneurs et leur état |
| `docker compose logs -f server` | Affiche les logs du back en direct |

Le code de `client/` et de `server/` est relié aux conteneurs : une modification est prise en compte
automatiquement, sans relancer Docker.

La base utilise l'image `postgres:17-alpine`.

## Création des tables

**Automatique** (décidé le 2026-12-17) : à **chaque démarrage**, le back exécute
[`server/db/init.sql`](../../server/db/init.sql) (`server/src/models/schema.ts`) et crée les tables qui manquent,
décrites dans [SQL/schema-base-de-donnees.md](SQL/schema-base-de-donnees.md).

- Rien n'est effacé : toutes les commandes sont en `IF NOT EXISTS`. Une nouvelle table ajoutée dans `init.sql`
  arrive donc toute seule au prochain `docker compose up`.
- Si la base n'est pas encore prête, le back réessaie 10 fois (toutes les 2 secondes), puis s'arrête avec un message clair.
- Le log du back affiche `Base de données prête : tables vérifiées`.

## Comptes de test (seed)

[`server/db/seed.ts`](../../server/db/seed.ts) crée des comptes pour se connecter en local :

```
docker compose exec server npm run seed
```

| Identifiant | Mot de passe | Rôle |
|-------------|--------------|------|
| `admin@test.fr` | `12345678` | admin |
| `test@test.fr` | `12345678` | student (classe « Classe test ») |

- Le script peut être relancé sans risque : un compte qui existe déjà n'est pas recréé.
- ⚠️ Mots de passe connus de tous : **uniquement en local**, jamais sur la base en ligne (Supabase).
  Le script refuse de se lancer si `NODE_ENV=production`.

## Modifier une table qui existe déjà

`IF NOT EXISTS` ne modifie **pas** une table existante : ajouter une colonne dans `init.sql` ne l'ajoute pas
à une base qui a déjà la table. Deux solutions :

- en local, repartir d'une base vide (les tables sont recréées au démarrage) :
  ```
  docker compose down -v   # ⚠️ supprime toutes les données de la base locale
  docker compose up
  ```
- ou ajouter la colonne à la main avec un `ALTER TABLE` (obligatoire en ligne, pour ne pas perdre de données).

Règle pour `init.sql` : chaque `CREATE TABLE` et `CREATE INDEX` est en `IF NOT EXISTS`, et aucun `DROP`,
`TRUNCATE` ni `DELETE FROM` (vérifié par `server/tests/schema.test.ts`).
