# Conventions front-end

## Stack
- React + **TypeScript**
- Node.js 26 (LTS), dans Docker ([../back/docker.md](../back/docker.md))
- Outil de build : _à compléter_

## Arborescence du code front
Le code du front est dans le dossier **`client/`**, à la racine du projet
(à ne pas confondre avec `IA/front/`, qui est la documentation).

_à compléter, par exemple :_
```
client/
├── Dockerfile        construction du conteneur du front
├── src/components/   composants réutilisables
├── src/pages/        pages
└── src/services/     appels à l'API
```

## Règles
- Un composant par fichier.
- _à compléter_

## Voir aussi
- Règles front-end : [regles.md](regles.md)
- Style : [../style/charte.md](../style/charte.md)
- Tests front : [../test/tests-unitaires.md](../test/tests-unitaires.md)
