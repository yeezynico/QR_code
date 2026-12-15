---
name: conventions-commit
description: À utiliser pour écrire un message de commit dans le projet QR_code. Applique la convention Conventional Commits.
---

# Convention de commit

Basée sur [Conventional Commits](https://www.conventionalcommits.org/fr/).

## Format

```
<type>(<portée>): <description>

<corps facultatif>
```

- **type** : obligatoire, voir la liste ci-dessous.
- **portée** : facultative, c'est la partie du projet touchée (`front`, `back`, `style`, `test`, `ia`…).
- **description** : obligatoire, en français, à l'impératif présent, sans majuscule au début ni point final,
  72 caractères maximum.
- **corps** : facultatif, séparé de la première ligne par une ligne vide. Une **courte liste à puces**
  (5 puces maximum) qui dit ce que fait le commit, fichier par fichier ou sujet par sujet.
  Lignes de 72 caractères maximum. Rester bref : le détail va dans la pull request.
- **pied** : aucun.

## Types autorisés

| Type       | Usage                                                    |
|------------|----------------------------------------------------------|
| `feat`     | Nouvelle fonctionnalité                                  |
| `fix`      | Correction de bug                                        |
| `docs`     | Documentation uniquement                                 |
| `style`    | Mise en forme du code (espaces, indentation), sans changement de logique |
| `refactor` | Restructuration du code, sans nouvelle fonctionnalité ni correction |
| `test`     | Ajout ou modification de tests                           |
| `chore`    | Maintenance (dépendances, configuration, outils)         |
| `perf`     | Amélioration des performances                            |
| `ci`       | Intégration continue                                     |

## Exemples

```
feat(back): ajoute la génération de QR code à partir d'une URL
```
```
fix(front): corrige l'affichage du QR code sur mobile
```
```
test(back): ajoute les tests unitaires du service de génération
```
```
docs(ia): ajoute la convention de commit
```

Avec un corps :
```
docs(ia): ajoute le schéma de la base et les droits par rôle

- schéma : tables users, classes, sessions, attendances et qr_codes
- droits-par-role : ce que peuvent faire admin, teacher et student
- index : ajout des deux nouveaux fichiers
```

## Règles

- Un commit = un changement logique. Ne pas mélanger une nouvelle fonctionnalité et une correction.
- Ne jamais commiter sur `main` ni sur `master` : voir [../../rules/regles-generales.md](../../rules/regles-generales.md).
- Ne jamais commiter ni pousser sans autorisation : proposer le message et demander la permission, voir [../../rules/regles-generales.md](../../rules/regles-generales.md) (section 4).
