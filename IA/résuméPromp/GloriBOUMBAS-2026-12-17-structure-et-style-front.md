# Structure et règles de style du front-end

- **Date :** 2026-12-17
- **Branche :** `docs/regles-front-2026-12-16`
- **Commit concerné :** `3cee3ca` — `docs(front): documente structure et règles de style`
- **Demande de commit :** « Peux tu push et commit on assurant que le main est à jour. »

## Prompts et résumés des réponses

1. **Prompt :** « fait git pull pour mettre à jour le projet »
   **Réponse :** Le pull a été effectué ; la branche était déjà à jour et les références distantes ont été actualisées.

2. **Prompt :** Créer `IA/style/règles.md` avec les règles CSS, les variables de couleur, l'effet de survol des boutons et la vérification du centrage.
   **Réponse :** Le fichier de règles de style a été créé.

3. **Prompt :** Ajouter la règle de curseur au survol des liens.
   **Réponse :** La règle `cursor: pointer` a été ajoutée.

4. **Prompt :** Ajouter les règles de responsive sur téléphone, tablette et ordinateur, de couleur des liens après clic, et de soulignement au survol.
   **Réponse :** Ces trois règles ont été ajoutées à `IA/style/règles.md`.

5. **Prompt :** Créer `IA/front/structure.md` pour décrire toute la structure du front.
   **Réponse :** Le document a été créé avec l'arborescence documentaire et une structure cible React/TypeScript.

6. **Prompt :** Décrire la page d'accueil avec trois onglets Admin, Intervenant et un troisième onglet initialement indiqué comme Intervenant, chacun avec un bouton de connexion centré.
   **Précision de l'utilisateur :** Le troisième onglet est **Étudiant**.
   **Réponse :** La page d'accueil et ses trois onglets ont été consignés dans `structure.md`.

7. **Prompt :** Détailler les pages Étudiant, Intervenant et Admin : signatures et QR code, messages d'absence, sessions, calendriers, classes, listes d'étudiants, feuilles de présence, statuts, validation, historique et calendrier des promotions.
   **Réponse :** Les fonctionnalités demandées ont été organisées dans `structure.md` par rôle.

8. **Prompt :** Distinguer visuellement les boutons **Sauvegarder** et **Effacer**.
   **Réponse :** La règle a été ajoutée à `IA/style/règles.md`.

9. **Prompt :** Ajouter une image de responsable pédagogique, d'intervenant et d'étudiant dans les onglets correspondants de la page d'accueil.
   **Réponse :** Cette consigne a été ajoutée aux règles de style.

10. **Prompt :** « Peux tu push et commit on assurant que le main est à jour. »
    **Réponse :** `main` local a été avancé jusqu'à `origin/main` (`acb3f4c`), la branche de documentation a été alignée dessus, puis le commit `3cee3ca` a été poussé. L'arbre de travail était propre après le push.

11. **Prompt :** Demander pourquoi les prompts et le résumé des réponses n'avaient pas été ajoutés dans `IA/résuméPromp/`.
    **Réponse :** L'oubli a été reconnu et ce récapitulatif a été créé après coup. Il n'a pas été ajouté rétroactivement au commit déjà poussé.

## Contenu du commit concerné

- Création de `IA/front/structure.md`, décrivant la structure actuelle du squelette client, les besoins des pages par rôle et une organisation cible.
- Création de `IA/style/règles.md`, regroupant les consignes de présentation demandées.
- Mise à jour de `main` local et alignement de la branche de documentation sur son état distant avant le commit et le push.
