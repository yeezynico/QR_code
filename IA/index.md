# Index IA : projet QR_code

> **Point d'entrée.** Toute IA (ou tout membre de l'équipe) qui travaille sur le projet lit ce fichier en premier,
> puis ouvre **seulement** les fichiers utiles à la tâche, en suivant le tableau ci-dessous.

## Le projet en bref

QR_code est un projet d'école (IPSSI) : une application qui permet de **générer et de lire des QR codes**.

| Élément    | Valeur          |
|------------|-----------------|
| Front-end  | React + TypeScript |
| Back-end   | Node.js 26 + Express |
| Base de données | PostgreSQL, hébergée sur Supabase |
| Tests      | Back : Vitest + supertest ; front : _à choisir_ |
| Temps réel | Socket.io ([back/temps-reel.md](back/temps-reel.md)) |
| Emails     | Mailtrap ([back/emails.md](back/emails.md)) |
| Hébergement | Vercel (front), Render (back), Supabase (BDD) ([hebergement.md](hebergement.md)) |
| Docker     | prévu, `docker-compose.yml` à la racine ([back/docker.md](back/docker.md)) |

## Organisation du dépôt

```
QR_code/
├── docker-compose.yml   lance le projet en local
├── client/              code du front React      → documenté dans IA/front/
├── server/              code du back Express     → documenté dans IA/back/
└── IA/                  documentation (ce dossier)
```

On développe **en local avec Docker** ; la mise en ligne est un bonus ([hebergement.md](hebergement.md)).

## Où trouver quoi

| Si la tâche concerne…                         | Lire                                             |
|-----------------------------------------------|--------------------------------------------------|
| Une page, un composant, l'interface           | [front/conventions.md](front/conventions.md)     |
| Les règles fonctionnelles et d'organisation du front | [front/regles.md](front/regles.md) |
| **Le back-end (point d'entrée)**              | [back/index.md](back/index.md)                   |
| La liste des API et ce qu'elles font          | [back/api.md](back/api.md)                       |
| L'arborescence et les conventions du code back | [back/conventions.md](back/conventions.md)       |
| Docker : où il est, à quoi il sert            | [back/docker.md](back/docker.md)                 |
| Le temps réel (Socket.io)                     | [back/temps-reel.md](back/temps-reel.md)         |
| L'envoi d'emails (Mailtrap, mot de passe oublié) | [back/emails.md](back/emails.md)              |
| L'hébergement (Vercel, Render, Supabase)      | [hebergement.md](hebergement.md)                 |
| Les tables, les champs, les liens entre données | [back/SQL/schema-base-de-donnees.md](back/SQL/schema-base-de-donnees.md) |
| Ce que chaque rôle (admin, teacher, student) a le droit de faire | [back/droits-par-role.md](back/droits-par-role.md) |
| Les couleurs, typos, le CSS, le responsive    | [style/charte.md](style/charte.md)               |
| **Écrire un test unitaire**                   | [skills/tests-unitaires/SKILL.md](skills/tests-unitaires/SKILL.md), puis [test/tests-unitaires.md](test/tests-unitaires.md) |
| **Règles obligatoires (à lire en premier)**   | [rules/regles-generales.md](rules/regles-generales.md) |
| **Règles obligatoires du back**               | [rules/regles-back.md](rules/regles-back.md)     |
| **Règles obligatoires des tests**             | [rules/regles-tests.md](rules/regles-tests.md)   |
| Écrire un message de commit                   | [skills/conventions-commit/SKILL.md](skills/conventions-commit/SKILL.md) |
| Ouvrir une pull request                       | [skills/pull-request/SKILL.md](skills/pull-request/SKILL.md) |
| Savoir où ranger un nouveau fichier dans `IA/` | [organisation.md](organisation.md) |
| Une procédure réutilisable (skill)            | [skills/](skills/)                               |
| Un agent spécialisé (relecteur, testeur…)     | [agents/](agents/)                               |
| Le résumé des demandes de chaque commit (règle 6) | [résuméPromp/](résuméPromp/)                 |

| Résumé de ce travail front/style               | [GloriBOUMBAS-2026-12-17-structure-et-style-front.md](résuméPromp/GloriBOUMBAS-2026-12-17-structure-et-style-front.md) |
| Résumé de l'archivage des prompts front        | [GloriBOUMBAS-2026-12-17-archivage-prompts-front.md](résuméPromp/GloriBOUMBAS-2026-12-17-archivage-prompts-front.md) |
| Les réflexions de l'équipe sur le projet      | [réflexion/](réflexion/) : [reflexion-generale.md](réflexion/reflexion-generale.md), [structure.md](réflexion/structure.md) (copie de `front/structure.md`) |


**Exemple :** pour « fais un test unitaire du service de génération de QR code », lire
`test/tests-unitaires.md` puis `back/conventions.md` (pour savoir où se trouve le code testé).

## Organisation du dossier

```
IA/
├── index.md        ← vous êtes ici
├── organisation.md comment est rangé ce dossier
├── hebergement.md  où est hébergée chaque partie
├── front/          conventions front-end
├── back/           back-end : index, API, conventions, droits, temps réel, emails, Docker
│   └── SQL/        base de données
├── style/          charte graphique et CSS
├── test/           stratégie et règles de tests
├── rules/          règles obligatoires (générales, back, tests)
├── skills/         procédures réutilisables
├── agents/         agents spécialisés
├── réflexion/      réflexions de l'équipe (réflexion générale, structure)
└── résuméPromp/    résumé de la demande de chaque commit
```

## Mettre l'index à jour

Si vous ajoutez un fichier dans `IA/`, ajoutez une ligne dans le tableau « Où trouver quoi ».
