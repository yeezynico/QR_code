---
name: pull-request
description: À utiliser pour préparer et ouvrir une pull request dans le projet QR_code.
---

# Ouvrir une pull request

Rappel : on ne pousse **jamais** sur `main` ni sur `master`. Tout changement arrive sur `main` par une pull request.
Voir [../../rules/regles-generales.md](../../rules/regles-generales.md).

## Avant d'ouvrir la pull request

1. Vérifier qu'on est sur une branche dédiée, et pas sur `main` ni sur `master`.
2. Vérifier que les tests passent.
3. Vérifier que les messages de commit respectent [../conventions-commit/SKILL.md](../conventions-commit/SKILL.md).
4. **Demander l'autorisation** de pousser la branche (règle 4) et attendre la réponse.

## Titre

Même format qu'un message de commit : `type(portée): description`.

Exemple : `feat(back): ajoute la génération de QR code à partir d'une URL`

## Description (modèle)

```markdown
## Quoi
Ce que fait la pull request, en une ou deux phrases.

## Pourquoi
Le besoin ou le problème qu'elle règle.

## Comment tester
1. Étape pour vérifier le changement
2. Résultat attendu

## Captures d'écran
(si l'interface change)
```

## Après l'ouverture

- Ne **jamais** merger la pull request soi-même : c'est l'équipe qui relit et qui valide.
- Corriger les remarques de relecture dans de nouveaux commits, chacun avec l'accord de l'utilisateur.
