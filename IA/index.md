# Index IA : projet QR_code

> **Point d'entrée.** Toute IA (ou tout membre de l'équipe) qui travaille sur le projet lit ce fichier en premier,
> puis ouvre **seulement** les fichiers utiles à la tâche, en suivant le tableau ci-dessous.

## Le projet en bref

QR_code est un projet d'école (IPSSI) : une application qui permet de **générer et de lire des QR codes**.

| Élément    | Valeur          |
|------------|-----------------|
| Front-end  | React |
| Back-end   | Node.js + Express |
| Base de données | _à compléter_ |
| Tests      | _à choisir_ (Jest ou Vitest) |

## Où trouver quoi

| Si la tâche concerne…                         | Lire                                             |
|-----------------------------------------------|--------------------------------------------------|
| Une page, un composant, l'interface           | [front/conventions.md](front/conventions.md)     |
| Les règles fonctionnelles et d'organisation du front | [front/regles.md](front/regles.md) |
| Une API, une route, la base de données        | [back/conventions.md](back/conventions.md)       |
| Les tables, les champs, les liens entre données | [back/SQL/schema-base-de-donnees.md](back/SQL/schema-base-de-donnees.md) |
| Ce que chaque rôle (admin, teacher, student) a le droit de faire | [back/droits-par-role.md](back/droits-par-role.md) |
| Les couleurs, typos, le CSS, le responsive    | [style/charte.md](style/charte.md)               |
| **Écrire un test unitaire**                   | [skills/tests-unitaires/SKILL.md](skills/tests-unitaires/SKILL.md), puis [test/tests-unitaires.md](test/tests-unitaires.md) |
| **Règles obligatoires (à lire en premier)**   | [rules/regles-generales.md](rules/regles-generales.md) |
| Écrire un message de commit                   | [skills/conventions-commit/SKILL.md](skills/conventions-commit/SKILL.md) |
| Ouvrir une pull request                       | [skills/pull-request/SKILL.md](skills/pull-request/SKILL.md) |
| Savoir où ranger un nouveau fichier dans `IA/` | [organisation.md](organisation.md) |
| Une procédure réutilisable (skill)            | [skills/](skills/)                               |
| Un agent spécialisé (relecteur, testeur…)     | [agents/](agents/)                               |

**Exemple :** pour « fais un test unitaire du service de génération de QR code », lire
`test/tests-unitaires.md` puis `back/conventions.md` (pour savoir où se trouve le code testé).

## Organisation du dossier

```
IA/
├── index.md        ← vous êtes ici
├── organisation.md comment est rangé ce dossier
├── front/          conventions front-end
├── back/           conventions back-end
│   └── SQL/        base de données
├── style/          charte graphique et CSS
├── test/           stratégie et règles de tests
├── rules/          règles générales du projet
├── skills/         procédures réutilisables
└── agents/         agents spécialisés
```

## Mettre l'index à jour

Si vous ajoutez un fichier dans `IA/`, ajoutez une ligne dans le tableau « Où trouver quoi ».
