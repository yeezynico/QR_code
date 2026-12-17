# Conventions back-end

## Stack
- Node.js 26 (LTS) + Express, dans Docker ([docker.md](docker.md))
- Base de données : PostgreSQL sur Supabase (voir le dossier [SQL/](SQL/))
- Temps réel : Socket.io ([temps-reel.md](temps-reel.md))
- Emails : Mailtrap ([emails.md](emails.md))

## Arborescence du code back
Le code du back est dans le dossier **`server/`**, à la racine du projet
(à ne pas confondre avec `IA/back/`, qui est la documentation).

_à compléter, par exemple :_
```
server/
├── Dockerfile        construction du conteneur du back
├── db/init.sql       création des tables PostgreSQL
├── src/routes/       définition des routes de l'API
├── src/controllers/  logique des requêtes
├── src/services/     logique métier (génération / lecture de QR code)
└── src/models/       accès aux données
```

## Règles
- La logique métier va dans les services, pas dans les routes.
- _à compléter_

## Voir aussi
- Index du back : [index.md](index.md)
- Liste des API : [api.md](api.md)
- Tests unitaires : [../test/tests-unitaires.md](../test/tests-unitaires.md)
