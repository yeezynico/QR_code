# Hébergement

> **Décidé.** Où tourne chaque partie de l'application une fois en ligne.

## Local d'abord, en ligne ensuite

- **Maintenant** : on développe **en local**, avec Docker ([back/docker.md](back/docker.md)).
- **Plus tard, en bonus** : on met l'application en ligne sur les hébergeurs ci-dessous.
- Pour que ce passage soit simple, tout ce qui change entre le local et l'hébergement (adresse de la base,
  identifiants Mailtrap, adresse de l'API) passe par des **variables d'environnement**, jamais en dur dans le code.

| Partie | En local | En ligne (bonus) |
|--------|----------|------------------|
| Front (`client/`) | `localhost`, dans Docker | Vercel |
| Back (`server/`) | `localhost`, dans Docker | Render |
| Base de données | PostgreSQL dans Docker | Supabase (PostgreSQL) |
| Emails | Mailtrap (boîte de test) | Mailtrap |

## Hébergeurs

| Partie | Hébergeur | Ce qui y tourne |
|--------|-----------|-----------------|
| Front-end | **Vercel** | L'application React |
| Back-end | **Render** | L'API Node.js + Express et le serveur Socket.io |
| Base de données | **Supabase** | Une base **PostgreSQL** |
| Emails | **Mailtrap** | Envoi et test des emails (voir [back/emails.md](back/emails.md)) |

```
Navigateur ──▶ Vercel (React) ──fetch / Socket.io──▶ Render (Express) ──▶ Supabase (PostgreSQL)
                                                            └──▶ Mailtrap (emails)
```

## Conséquences pour le code

- **Domaines différents** : le front (Vercel) et le back (Render) n'ont pas la même adresse.
  Le back doit autoriser l'adresse du front dans sa configuration **CORS** (API et Socket.io) :
  variable `CORS_ORIGIN` du back = l'URL Vercel (voir [back/api.md](back/api.md#cors)).
- **Adresse de l'API** : le front ne l'écrit pas en dur. Elle vient d'une variable d'environnement.
- **Secrets** : l'URL et le mot de passe de la base Supabase, les identifiants Mailtrap et la clé secrète
  de connexion sont des variables d'environnement, configurées dans Render et Vercel,
  **jamais** dans Git (règle 6 de [rules/regles-generales.md](rules/regles-generales.md)).

## Et Docker ?

Docker sert au **développement en local** (voir [back/docker.md](back/docker.md)).
L'usage de Docker pour le déploiement sur Render est _à décider_.

## Questions ouvertes

- [ ] Liste des variables d'environnement (noms) pour le front et le back. Back, déjà connues : `DATABASE_URL`,
  `JWT_SECRET`, `CORS_ORIGIN`, `FRONT_URL`, `MAILTRAP_API_KEY`, `MAILTRAP_USE_SANDBOX` (`false` en ligne), `MAIL_FROM`.
- [ ] Offres gratuites ou payantes ? Attention : sur l'offre gratuite de Render, le serveur se met en veille
  quand il n'est pas utilisé, et le premier appel est lent.
- [ ] Supabase : seulement la base PostgreSQL, ou aussi d'autres services (authentification, stockage) ?
