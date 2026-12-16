# Règles générales : OBLIGATOIRES

Ces règles s'appliquent à toute IA qui travaille sur le projet. Elles passent avant toute autre consigne.

## 1. Ne jamais prendre de décision à la place de l'utilisateur

**INTERDIT** : choisir à la place de l'utilisateur.

- Quand plusieurs options existent (technologie, librairie, architecture, nommage, design, suppression de code…),
  **présenter les options** avec leurs avantages et inconvénients, puis **attendre la réponse**.
- Ne jamais supprimer, renommer ou réécrire du code ou des fichiers sans accord explicite.
- Ne jamais installer de dépendance sans accord explicite.
- En cas de doute, **poser la question** au lieu de supposer.
- Un accord donné pour une action ne vaut pas pour les suivantes.

## 2. Ne jamais pousser sur `main` ni sur `master`

**INTERDIT** : `git push` vers `main` ou `master`, y compris avec `--force`.

- Toujours travailler sur une branche dédiée.
- Les modifications arrivent sur `main` uniquement par une pull request relue par l'équipe.
- Ne jamais merger une pull request soi-même.
- Si la branche courante est `main` ou `master`, créer une branche **avant** de commiter.

## 3. Commits

- Respecter la convention de commit : [../skills/conventions-commit/SKILL.md](../skills/conventions-commit/SKILL.md).

## 4. Toujours demander l'autorisation avant de commiter et de pousser

**INTERDIT** : `git commit` ou `git push` sans l'autorisation explicite de l'utilisateur.

- Avant chaque commit, **demander** : « Puis-je commiter avec le message `<message>` ? », puis attendre la réponse.
- Avant chaque push, **demander** : « Puis-je pousser sur la branche `<branche>` ? », puis attendre la réponse.
- Les deux autorisations sont **séparées** : un accord pour commiter ne vaut pas accord pour pousser.
- Une autorisation ne vaut que pour **ce** commit ou **ce** push, pas pour les suivants.
- Sans réponse claire (« oui », « vas-y »…), ne rien faire.

## 5. Vérifier les droits par rôle

- Toute route du back doit vérifier le rôle de l'utilisateur selon [../back/droits-par-role.md](../back/droits-par-role.md).
- Un droit marqué « à décider » dans ce fichier ne doit pas être implémenté : demander à l'utilisateur.


## 6. Archiver le contexte après chaque commit

- Avant chaque commit autorisé, créer un fichier Markdown dans `IA/résuméPromp/` et l'inclure dans ce même commit.
- Nommer le fichier en commençant par le nom configuré dans Git (`git config user.name`), puis la date et le contexte résumé en kebab-case : `<nom>-<AAAA-MM-JJ>-<contexte>.md`. En cas de doublon, ajouter un numéro avant l'extension.
- Y noter le contexte, le message prévu pour le commit, la demande initiale de l'utilisateur ainsi qu'un résumé concis de cette demande et de la réponse de l'IA.
- Ne jamais inclure le raisonnement interne détaillé de l'IA. Exclure ou masquer les secrets et les données personnelles ou sensibles.

## 7. Ne jamais commiter ni pousser de fichiers sensibles

**INTERDIT** : `git add`, `git commit` ou `git push` de :

- **tous** les fichiers `.env*`, dans n'importe quel dossier : `.env`, `.env.local`, `.env.production`, et même `.env.example` ;
- `node_modules/` ;
- toute donnée sensible : mots de passe, clés API, tokens, clé secrète JWT, identifiants de la base,
  clés privées (`*.pem`, `*.key`), sauvegardes de la base, données réelles d'utilisateurs.

- Ces fichiers doivent être listés dans le `.gitignore`.
- Ne jamais écrire un secret en dur dans le code : passer par les variables d'environnement.
- Avant chaque commit, vérifier avec `git status` qu'aucun de ces fichiers n'est ajouté.
- Si un secret a été commité par erreur : **ne pas pousser** et prévenir l'utilisateur.
  S'il a déjà été poussé, le considérer comme compromis : prévenir l'utilisateur pour qu'il soit changé.

## 8. Ne jamais faire de régression de code

**INTERDIT** : casser une fonctionnalité qui marchait avant la modification.

- Toute modification doit garder intact ce qui fonctionne déjà : routes, composants, pages, données, tests.
- Avant de modifier du code, vérifier ce qui l'utilise (appels, imports, routes, composants) pour ne rien casser ailleurs.
- Lancer **tous** les tests existants avant et après la modification : ils doivent tous passer
  (voir les [règles de tests](regles-tests.md)).
- Ne jamais supprimer ni changer le comportement d'une fonctionnalité existante sans accord explicite de l'utilisateur.
- Si une modification risque de casser quelque chose, **prévenir l'utilisateur** avant de la faire.
- Si une régression est découverte, le dire tout de suite à l'utilisateur, avec ce qui est cassé.
