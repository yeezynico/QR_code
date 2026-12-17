# Règles de tests : OBLIGATOIRES

Ces règles s'appliquent à toute IA qui écrit ou modifie du code (front React ou back Node/Express).
Elles complètent les [règles générales](regles-generales.md), qui passent avant.
La procédure pour écrire un test est dans le skill [../skills/tests-unitaires/SKILL.md](../skills/tests-unitaires/SKILL.md).

## 1. Toute fonctionnalité a ses tests

- Tout nouveau code (route API, controller, model, composant React) arrive **avec** ses tests unitaires.
- Les tests couvrent le cas nominal, les cas limites et les cas d'erreur.

## 2. Tester les droits par rôle

- Chaque route du back est testée avec un rôle **autorisé** et un rôle **interdit**,
  selon [../back/droits-par-role.md](../back/droits-par-role.md).

## 3. Les tests passent avant de commiter

- Lancer les tests avant de demander l'autorisation de commiter.
- Si un test échoue, le dire à l'utilisateur avec le message d'erreur : ne jamais le cacher.

## 4. Ne jamais tricher avec un test

**INTERDIT**, sauf accord explicite de l'utilisateur :

- supprimer ou désactiver un test (`.skip`, mise en commentaire) pour que la suite passe ;
- modifier un test pour qu'il accepte un résultat faux.

## 5. Pas de vraies données dans les tests

- Les tests n'utilisent **jamais** la vraie base de données : simuler (mock) les dépendances externes.
- Pas de vraies données d'utilisateurs ni de vrais secrets dans les tests (voir la règle 6 des [règles générales](regles-generales.md)).
