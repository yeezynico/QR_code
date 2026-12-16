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

Le fichier `docker-compose.yml` sera à la **racine du projet** :

```
QR_code/
├── docker-compose.yml   lance les conteneurs du projet
├── IA/                  documentation
└── …                    code du front et du back
```

## Ce qu'il lancera

_à décider_ :

- [ ] Quels conteneurs : le back seul, le back et la base de données, ou aussi le front ?
- [ ] Où mettre le ou les `Dockerfile` (un par application : back, front) ?
- [ ] Quelle base de données (voir les questions ouvertes de [SQL/schema-base-de-donnees.md](SQL/schema-base-de-donnees.md)) ?
- [ ] Où ranger les variables d'environnement (mot de passe de la base, clé secrète…) : fichier `.env` non commité ?

## Commandes

_à compléter une fois le Docker créé_ (par exemple `docker compose up`).
