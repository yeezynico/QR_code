# Temps réel : Socket.io

> **Décidé : le projet utilise Socket.io.** Pas encore codé.

## À quoi il sert

Avec `fetch`, c'est toujours le front qui demande et le back qui répond.
Socket.io garde une **connexion ouverte** entre le navigateur et le serveur : le back peut **envoyer une information
au front au moment où elle arrive**, sans que le front la demande.

```
Étudiant ──POST /api/attendances──▶ back ──Socket.io──▶ écran de l'intervenant (mis à jour aussitôt)
```

## Usages prévus

- [ ] Notifications instantanées : _à préciser_ (qui les reçoit, pour quels événements)
- [ ] Liste de présence de l'intervenant mise à jour en direct quand un étudiant signe : _à confirmer_
- [ ] Changement du QR code à l'écran, si le QR code change toutes les X secondes : _à confirmer_
  (voir les questions ouvertes de [SQL/schema-base-de-donnees.md](SQL/schema-base-de-donnees.md))

## Où il tourne

- **Serveur** : dans le back Node.js + Express (librairie `socket.io`), hébergé sur Render
  (voir [../hebergement.md](../hebergement.md)).
- **Client** : dans le front React (librairie `socket.io-client`).

## Points à respecter

- Une connexion Socket.io vérifie que l'utilisateur est connecté, comme une route de l'API.
- Un utilisateur ne reçoit que les événements qu'il a le droit de voir
  ([droits-par-role.md](droits-par-role.md)), par exemple avec une « room » par session.
- Le front (Vercel) et le back (Render) sont sur des domaines différents : configurer le CORS de Socket.io.

## Questions ouvertes

- [ ] Liste des événements et de leur nom (ex. `attendance:created`).
- [ ] Qui reçoit quoi : intervenant, étudiant, admin ?
