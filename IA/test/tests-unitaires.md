# Tests unitaires

## Outils
- Back (Node/Express) : **Vitest + supertest** (supertest appelle les routes Express sans lancer le serveur)
- Front (React) : _à choisir_ (Jest ou Vitest, avec React Testing Library)

## Où placer les tests
_à compléter, par exemple :_
- Back : `server/tests/`, avec le même nom que le fichier testé suivi de `.test` (`users.routes.test.ts`).
  Les données de test partagées (faux utilisateurs, création de tokens) sont dans `server/tests/helpers.ts`.
- Front : à côté du composant (`Button.test.jsx`)

## Lancer les tests
```bash
cd server
npm test        # back : lance tous les tests Vitest une fois
```

Côté back, le model (`src/models/*.model.ts`) et `bcrypt` sont simulés avec `vi.mock` :
les tests n'utilisent jamais la vraie base.

## Règles
- Un test vérifie **un seul** comportement.
- Structure Arrange / Act / Assert.
- Nom explicite : `doit générer un QR code valide à partir d'une URL`.
- Couvrir le cas nominal, les cas limites (chaîne vide, URL trop longue) et les erreurs.
- Simuler (mock) les dépendances externes : base de données, réseau, système de fichiers.

## Voir aussi
- Où se trouve le code back : [../back/conventions.md](../back/conventions.md)
- Où se trouve le code front : [../front/conventions.md](../front/conventions.md)
