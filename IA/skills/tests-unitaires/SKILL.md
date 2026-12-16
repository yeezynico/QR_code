---
name: tests-unitaires
description: À utiliser pour écrire un test unitaire dans le projet QR_code (front React ou back Node/Express).
---

# Écrire un test unitaire

Les conventions de test (outils, emplacement, règles) se trouvent dans
[../../test/tests-unitaires.md](../../test/tests-unitaires.md). Ce skill décrit la **procédure**.
Les obligations à respecter sont dans [../../rules/regles-tests.md](../../rules/regles-tests.md).

## Étapes

1. **Lire les conventions** : [../../test/tests-unitaires.md](../../test/tests-unitaires.md).
2. **Trouver le code à tester** :
   - back : [../../back/conventions.md](../../back/conventions.md)
   - front : [../../front/conventions.md](../../front/conventions.md)
3. **Lister les cas à couvrir** et les montrer à l'utilisateur avant d'écrire le test :
   - le cas nominal ;
   - les cas limites (valeur vide, valeur trop longue…) ;
   - les cas d'erreur.
4. **Écrire le test** en suivant Arrange / Act / Assert, avec un nom explicite.
5. **Simuler (mock)** les dépendances externes : base de données, réseau, fichiers.
6. **Lancer les tests** et vérifier qu'ils passent.
7. **Montrer le résultat** à l'utilisateur. Ne pas commiter sans son autorisation (règle 4).

## Exemple de nom de test

`doit générer un QR code valide à partir d'une URL`
