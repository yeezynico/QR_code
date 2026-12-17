# Règles back-end : OBLIGATOIRES

Ces règles s'appliquent à toute IA qui travaille sur le back (Node.js + Express).
Elles complètent les [règles générales](regles-generales.md), qui passent avant.

## 1. Toujours passer par l'API

- Le front ne parle **jamais** directement à la base de données : uniquement par les routes de l'API.
- Toutes les routes commencent par `/api`.
- Les routes suivent le style **REST**, avec des **noms en anglais** comme le schéma de la base
  (ex. `POST /api/sessions`, `GET /api/sessions/:id/attendances`).
- Les réponses sont en **JSON**.

## 2. Documenter chaque route

- Toute route ajoutée, modifiée ou supprimée est reportée dans [../back/api.md](../back/api.md).
- Une route marquée « à décider » dans `api.md` ne doit pas être implémentée : demander à l'utilisateur.

## 3. Vérifier la connexion et le rôle

- Toute route (sauf la connexion et le mot de passe oublié) vérifie que l'utilisateur est connecté.
- Toute connexion Socket.io vérifie aussi que l'utilisateur est connecté.
- Toute route vérifie le rôle selon [../back/droits-par-role.md](../back/droits-par-role.md).

## 4. Ranger le code à sa place

- La logique métier va dans les **controllers**, pas dans les routes ; les requêtes SQL vont dans les **models**
  (voir [../back/conventions.md](../back/conventions.md)).

## 5. Protéger les données

- Le mot de passe n'est **jamais** stocké en clair : uniquement son hash.
- `password_hash` n'est **jamais** renvoyé dans une réponse de l'API, ni écrit dans les logs.
