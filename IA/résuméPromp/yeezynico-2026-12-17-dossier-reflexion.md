# Dossier réflexion

- **Date :** 2026-12-17
- **Contexte :** documentation de l'équipe, après le merge des routes sessions, QR code et présences (PR #19)
- **Message de commit prévu :** `docs(ia): ajoute le dossier réflexion`

## Demande initiale

« Crée un dossier réflexion et ajoute dedans le fichier (copie et colle-le) structure.md, et crée aussi une
réflexion générale : je fais un copier-coller de mon texte. »

## Questions de l'IA et réponses de l'utilisateur

| Question | Réponse |
|----------|---------|
| Nom et emplacement du dossier : `IA/réflexion/`, `IA/réfléction/` ou à la racine ? | **`IA/réflexion/`** |

## Résumé

- **`IA/réflexion/structure.md`** : copie de `IA/front/structure.md` (l'original reste en place), avec deux liens
  corrigés (`../front/conventions.md`, `../front/regles.md`) pour qu'ils marchent depuis le nouveau dossier.
- **`IA/réflexion/reflexion-generale.md`** : la réflexion générale de l'équipe, texte collé par l'utilisateur
  (stack, rôles, QR code et signature, données, idées bonus).
- **Index** : dossier ajouté dans `IA/index.md` et `IA/organisation.md`.
- Branche dédiée `docs/reflexion`, partie de `main`.

## Vérifications (avant le commit)

| Vérification | Résultat |
|--------------|----------|
| Fichiers sensibles (`.env`, secrets, données personnelles) | ✅ aucun |
| Code modifié | ✅ aucun (documentation uniquement) |
