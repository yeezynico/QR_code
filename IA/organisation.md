# Organisation du dossier IA

Ce fichier explique **où ranger chaque information**. À lire avant d'ajouter un fichier dans `IA/`.

## Les 3 types de fichiers

| Type        | Dossier    | Rôle                                          | Quand l'IA le lit             |
|-------------|------------|-----------------------------------------------|-------------------------------|
| **Rule**    | `rules/`   | Une obligation ou une interdiction (« toujours », « jamais ») | **À chaque tâche**             |
| **Skill**   | `skills/`  | Une procédure pas à pas pour une tâche précise | Seulement quand la tâche arrive |
| **Agent**   | `agents/`  | Un rôle spécialisé (relecteur, testeur…), avec sa mission et ses outils | Quand on lui confie une tâche   |

En plus, les dossiers **par domaine** contiennent les connaissances du projet :

| Dossier  | Contenu                                                |
|----------|--------------------------------------------------------|
| `front/` | Conventions React, arborescence du front               |
| `back/`  | Index du back, API, conventions Node/Express, droits par rôle, Docker ; `SQL/` pour la base de données |
| `style/` | Charte graphique et CSS                                |
| `test/`  | Outils et conventions de tests                         |

Le dossier `réflexion/` regroupe les réflexions de l'équipe sur le projet (réflexion générale, structure).

Le dossier `résuméPromp/` garde un résumé de la demande de chaque commit
(règle 6 de [rules/regles-generales.md](rules/regles-generales.md)).

## Où ranger une nouvelle information ?

```
C'est une obligation ou une interdiction valable tout le temps ?
├── oui → rules/
└── non → C'est une procédure à suivre pour une tâche précise ?
          ├── oui → skills/<nom-du-skill>/SKILL.md
          └── non → C'est un rôle à confier à un assistant spécialisé ?
                    ├── oui → agents/<nom-de-l-agent>.md
                    └── non → C'est une connaissance du projet → front/, back/, style/ ou test/
```

**Exemple avec les tests :**
- « Toute fonctionnalité doit avoir des tests » → rule (obligation)
- « Comment écrire un test, étape par étape » → skill `skills/tests-unitaires/`
- « On utilise tel outil, les tests sont rangés ici » → connaissance `test/tests-unitaires.md`
- « Un assistant qui écrit et vérifie les tests » → agent `agents/testeur.md`

## Règles de rangement

- **Un fichier = un sujet.** Une rule, un skill ou un agent par fichier.
- **Noms en `kebab-case`**, en français : `conventions-commit`, `pull-request`.
- **Skills** : un dossier par skill, avec un fichier `SKILL.md` qui commence par un en-tête `name` / `description`.
- **Agents** : un fichier `.md` par agent, avec un en-tête `name` / `description` / `tools`.
- **Rules courtes** : elles sont lues à chaque tâche, donc le détail va dans un skill ou un dossier de domaine.
- **Pas de doublon** : si une information existe déjà, on fait un lien vers elle au lieu de la recopier.
- **Mettre à jour [index.md](index.md)** à chaque ajout de fichier.
