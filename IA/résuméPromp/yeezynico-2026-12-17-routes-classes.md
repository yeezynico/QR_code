# Routes des classes

- **Date :** 2026-12-17
- **Contexte :** gestion des classes (groupes d'élèves) par l'admin, selon `IA/back/api.md`
- **Message de commit prévu :** `feat(back): ajoute les routes des classes`

## Demande de l'utilisateur (reformulée pour cette feature)

« Crée les routes et le back des classes : lister, voir, créer, modifier et supprimer une classe, avec les
droits par rôle, les logs et les tests. »

## Demande d'origine

« Crée les routes qui manquent », puis : « Si j'ai créé la route et back classes, je fais une branche pour
ça avec les fichiers dédiés. »

## Choix faits pour rester simple

- Supprimer une classe qui contient encore des utilisateurs ou des sessions : **refusé (409)**, rien n'est
  supprimé en cascade, `init.sql` n'est pas modifié.
- `getId` et `getBody` (lecture de l'id et refus des champs inconnus) sont partagés dans
  `middlewares/errorHandler.ts`, au lieu d'être recopiés dans chaque controller ; le controller users les utilise aussi.

## Bug corrigé (trouvé à la relecture)

- `getId` acceptait un id plus grand que ce qu'accepte un `integer` PostgreSQL (2147483647) : la requête SQL
  plantait et l'API répondait **500** au lieu de **400** (constaté sur `main` avec `GET /api/users/99999999999`).
  Il acceptait aussi `1e2` (lu comme 100) et `0x10` (lu comme 16). Désormais : chiffres uniquement, entre 1 et
  2147483647, sinon 400. Corrige aussi les routes users, qui utilisent la même fonction.

## Résumé

- Routes `/api/classes` : liste (admin), voir (admin, ou teacher et student pour leur classe), créer,
  modifier, supprimer (admin). Codes : 200, 201, 204, 400, 401, 403, 404, 409.
- Fichiers : `classes.model.ts`, `classes.controller.ts`, `classes.routes.ts`, branchement dans `app.ts`,
  `tests/classes.routes.test.ts` ; doc `api.md` et `conventions.md`.

## Vérifications

- `npm test` : 96 / 96 tests passent (27 nouveaux, aucun ancien test modifié) ; typage OK ; pas de code mort.
- Parcours sur une vraie base PostgreSQL : créer, nom en double (409), renommer, supprimer une classe vide (204),
  refus de supprimer une classe non vide (409), student qui voit sa classe (200) ou une autre (403).
