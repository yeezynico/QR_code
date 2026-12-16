# Docker

> **Statut : prévu, pas encore créé.** Ce fichier décrit le Docker qui sera ajouté au projet.
> Ne pas créer les fichiers Docker sans l'accord de l'utilisateur ([../rules/regles-generales.md](../rules/regles-generales.md)).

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
├── .env.example         modèle du .env, sans vraies valeurs (commité)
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

_à compléter une fois le Docker créé_ (par exemple `docker compose up`).
