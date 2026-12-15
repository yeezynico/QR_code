---
name: conventions-commit
description: À utiliser pour écrire un message de commit dans le projet QR_code. Applique la convention Conventional Commits.
---

# Convention de commit

Basée sur [Conventional Commits](https://www.conventionalcommits.org/fr/).

## Format

```
<type>(<portée>): <description>
```

Le message tient sur **une seule ligne** : pas de corps ni de pied.

- **type** : obligatoire, voir la liste ci-dessous.
- **portée** : facultative, c'est la partie du projet touchée (`front`, `back`, `style`, `test`, `ia`…).
- **description** : obligatoire, en français, à l'impératif présent, sans majuscule au début ni point final,
  72 caractères maximum.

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

## Règles

- Un commit = un changement logique. Ne pas mélanger une nouvelle fonctionnalité et une correction.
- Ne jamais commiter sur `main` ni sur `master` : voir [../../rules/regles-generales.md](../../rules/regles-generales.md).
- Ne jamais commiter ni pousser sans autorisation : proposer le message et demander la permission, voir [../../rules/regles-generales.md](../../rules/regles-generales.md) (section 4).
