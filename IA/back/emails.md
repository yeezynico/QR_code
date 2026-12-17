# Envoi d'emails : Mailtrap

> **Décidé : le projet utilise Mailtrap**, avec le paquet officiel `mailtrap` (décidé le 2026-12-17).
> **Codé** : l'email « mot de passe oublié » (`server/src/mail.ts`).

## À quoi il sert

Le back envoie des emails aux utilisateurs. **Mailtrap** permet de les tester en développement sans risque :
les emails sont capturés dans une boîte de test et n'arrivent pas chez de vrais destinataires.

## Emails prévus

| Email | Envoyé à | Quand |
|-------|----------|-------|
| Mot de passe oublié | L'utilisateur qui l'a demandé | Après `POST /api/auth/forgot-password` (voir [api.md](api.md)) |
| Alerte d'absence | _à décider_ (étudiant, admin ?) | _à décider_ (fin de session ? fin de journée ?) |
| Lien de vérification en distanciel | Les étudiants choisis par l'intervenant | Idée pour plus tard, voir [../agents/idéebounus.md](../agents/idéebounus.md) |

## Mot de passe oublié : déroulé

1. L'utilisateur saisit son email : `POST /api/auth/forgot-password`.
2. Le back crée un **jeton** aléatoire, valable **30 minutes**, et envoie un email avec un lien
   `<FRONT_URL>/reset-password?token=<jeton>`. En base, seul le **hash SHA-256** du jeton est stocké
   (table `password_reset_tokens`).
3. L'utilisateur clique sur le lien et choisit un nouveau mot de passe : `POST /api/auth/reset-password`.
4. Le back vérifie le mot de passe (8 caractères minimum) **avant** le jeton, pour qu'un mot de passe refusé ne fasse
   pas perdre le lien. Puis il vérifie le jeton (existe, pas expiré, pas déjà utilisé), enregistre le hash du nouveau
   mot de passe et invalide **tous** les liens encore valables de l'utilisateur.

La réponse de l'étape 1 est la même que l'email existe ou non, pour ne pas révéler quels comptes existent.
Si l'envoi de l'email échoue, la réponse est **aussi** 200 (un 500 révélerait que le compte existe) :
l'erreur est écrite dans les logs (`ERROR MAIL mot de passe oublié non envoyé user=3(student) - ...`), jamais le jeton.

À savoir : changer son mot de passe ne déconnecte pas les sessions déjà ouvertes (un token JWT reste valable 8 h).

## Où il tourne

- Dans le back Node.js + Express, avec le paquet officiel **`mailtrap`** (`server/src/mail.ts`).
- Les identifiants Mailtrap vont dans le `.env`, **jamais** dans le code ni dans Git
  (règle 7 de [../rules/regles-generales.md](../rules/regles-generales.md)).

| Variable (dans le `.env`) | Rôle |
|---------------------------|------|
| `MAILTRAP_API_KEY` | Clé API Mailtrap ([mailtrap.io/api-tokens](https://mailtrap.io/api-tokens)) |
| `MAILTRAP_USE_SANDBOX` | `true` en local (par défaut) : les emails arrivent dans la **boîte de test** Mailtrap, pas chez le vrai destinataire |
| `MAILTRAP_SANDBOX_ID` | Id de la boîte de test (Mailtrap → Sandboxes → la boîte → le nombre dans l'URL) |
| `MAIL_FROM` | Facultatif : adresse de l'expéditeur (par défaut `no-reply@qr-code.test`) |
| `FRONT_URL` | Adresse du front dans le lien (dans `docker-compose.yml` : `http://localhost:5173`) |

Sans `MAILTRAP_API_KEY`, tout marche sauf l'envoi : la route répond 200 et l'erreur est dans les logs.

## Questions ouvertes

- [ ] En production : Mailtrap aussi (offre d'envoi réel), ou un autre service ?
- [ ] Alerte d'absence : qui la reçoit, et à quel moment ?
- [x] Où stocker les jetons de réinitialisation : **nouvelle table `password_reset_tokens`**
  ([SQL/schema-base-de-donnees.md](SQL/schema-base-de-donnees.md)), décidé le 2026-12-17.
- [x] Durée de validité du lien de réinitialisation : **30 minutes**, une seule utilisation (décidé le 2026-12-17).
