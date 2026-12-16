# Envoi d'emails : Mailtrap

> **Décidé : le projet utilise Mailtrap.** Pas encore codé.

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
2. Le back crée un **jeton** aléatoire avec une date d'expiration, et envoie un email avec un lien.
3. L'utilisateur clique sur le lien et choisit un nouveau mot de passe : `POST /api/auth/reset-password`.
4. Le back vérifie le jeton (existe, pas expiré, pas déjà utilisé), enregistre le hash du nouveau mot de passe
   et invalide le jeton.

La réponse de l'étape 1 est la même que l'email existe ou non, pour ne pas révéler quels comptes existent.

## Où il tourne

- Dans le back Node.js + Express, en général avec la librairie **Nodemailer** : _à confirmer_.
- Les identifiants Mailtrap vont dans le `.env`, **jamais** dans le code ni dans Git
  (règle 6 de [../rules/regles-generales.md](../rules/regles-generales.md)).

## Questions ouvertes

- [ ] En production : Mailtrap aussi (offre d'envoi réel), ou un autre service ?
- [ ] Alerte d'absence : qui la reçoit, et à quel moment ?
- [ ] Où stocker les jetons de réinitialisation : nouvelle table dans
  [SQL/schema-base-de-donnees.md](SQL/schema-base-de-donnees.md) ?
- [ ] Durée de validité du lien de réinitialisation ?
