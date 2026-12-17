# Temps réel : Socket.io

> **Statut : codé** (`server/src/socket.ts`, `server/src/controllers/realtime.controller.ts`).
> Usage codé : la **liste de présence en direct** (décidé le 2026-12-17).

## À quoi il sert

Avec `fetch`, c'est toujours le front qui demande et le back qui répond.
Socket.io garde une **connexion ouverte** entre le navigateur et le serveur : le back peut **envoyer une information
au front au moment où elle arrive**, sans que le front la demande.

```
Étudiant ──POST /api/attendances──▶ back ──Socket.io──▶ écran de l'intervenant (mis à jour aussitôt)
```

## Qui reçoit quoi (décidé le 2026-12-17)

Chaque session a sa « room » (`session:<id>`), comme un canal. Ceux qui la suivent voient les signatures arriver.

| Rôle | Peut suivre une session en direct ? |
|------|-------------------------------------|
| `admin` | ✅ toutes les sessions |
| `teacher` | ✅ ses sessions uniquement |
| `student` | ❌ jamais : un étudiant ne voit pas si un autre a signé |

## Les événements

| Événement | Sens | Données | Réponse |
|-----------|------|---------|---------|
| `session:join` | front → back | l'id de la session (ex. `45`) | `{ ok: true }` ou `{ error: "message" }` |
| `session:leave` | front → back | l'id de la session | `{ ok: true }` |
| `attendance:signed` | back → front | la présence signée, **même format qu'une ligne de la feuille d'émargement** | — |

Exemple de `attendance:signed` :

```json
{ "id": 900, "session_id": 45, "student_id": 12, "status": "present",
  "signed_at": "2026-12-16T09:04:00.000Z", "last_name": "Dupont", "first_name": "Léa" }
```

Erreurs possibles de `session:join` (mêmes messages que l'API) : `L'id de la session doit être un entier positif`,
`Accès refusé : rôle student non autorisé`, `Accès refusé : cette session n'est pas la vôtre`,
`Session introuvable`, `Erreur interne du serveur`.

`attendance:signed` n'est envoyé que si la signature est acceptée (201) : rien pour un 403, 404 ou 409.

## Côté front (React, avec `socket.io-client`)

```js
import { io } from 'socket.io-client';

const socket = io('http://localhost:3000', { auth: { token } }); // le même token JWT que pour l'API

socket.on('connect_error', (err) => console.log(err.message)); // ex. "Token invalide ou expiré"

const answer = await socket.emitWithAck('session:join', 45);   // { ok: true } ou { error }
socket.on('attendance:signed', (presence) => {
  // ajouter ou mettre à jour la ligne de presence.student_id dans la liste affichée
});
```

- Au chargement de la page, le front récupère d'abord la feuille complète avec `GET /api/sessions/:id/attendances`,
  puis met à jour la liste avec `attendance:signed`.
- Après une coupure (wifi), Socket.io se reconnecte tout seul, mais il faut **refaire `session:join`** et recharger
  la feuille : les signatures arrivées pendant la coupure ne sont pas renvoyées.
- En local, on peut aussi passer par le proxy de Vite : ajouter `'/socket.io': { target: ..., ws: true }` dans
  `client/vite.config.ts`, puis `io({ auth: { token } })` sans adresse.

## Où il tourne

- **Serveur** : dans le back Node.js + Express (librairie `socket.io`), sur le **même port** que l'API
  (`server/src/index.ts`). Hébergé sur Render (voir [../hebergement.md](../hebergement.md)).
- **Client** : dans le front React (librairie `socket.io-client`).

## Points respectés

- **Connexion** : le token JWT est obligatoire (`auth: { token }`), vérifié comme pour l'API
  (`authenticate` dans `middlewares/auth.ts`). Sans token ou avec un mauvais token : connexion refusée.
- **Droits** : vérifiés à chaque `session:join` ([droits-par-role.md](droits-par-role.md)).
- **CORS** : même règle que l'API, variable `CORS_ORIGIN` (`middlewares/cors.ts`, voir [api.md](api.md#cors)).
- **Logs** : une ligne par connexion, refus et `session:join`, au même format que l'API
  (`INFO  SOCKET session:join 45 user=2(teacher)`). Le token n'est jamais écrit.
- L'utilisateur est vérifié à la connexion : si son compte est supprimé ou son rôle changé ensuite, cela compte
  à sa prochaine connexion (comme un token, valable 8 h au plus).

## Usages non codés

- [ ] Envoyer le nouveau QR code à l'écran quand il est renouvelé (`qr-code:renewed`) : non retenu pour l'instant,
  le front rappelle `GET /api/sessions/:id/qr-code` avant `expires_at`.
- [ ] Confirmation à l'étudiant : non retenu, la réponse 201 de `POST /api/attendances` suffit.
- [ ] Autres notifications : _à préciser_.
