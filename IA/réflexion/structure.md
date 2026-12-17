# Structure du front-end

## État actuel

Le dépôt contient les documents de référence dans `IA/front/` et un squelette
React avec TypeScript et Vite dans `client/`. Le code de `App.tsx` est encore
celui de la page de démarrage Vite ; les pages métier décrites plus bas restent
à implémenter.

```text
IA/front/
├── conventions.md
├── regles.md
└── structure.md

client/
├── public/
│   ├── favicon.svg
│   └── icons.svg
├── src/
│   ├── assets/
│   │   ├── hero.png
│   │   ├── react.svg
│   │   └── vite.svg
│   ├── App.css
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── index.html
├── package.json
├── tsconfig*.json
└── vite.config.ts
```

## Page d'accueil

À l'arrivée sur le site, l'utilisateur voit la page d'accueil avec trois
onglets :

1. **Admin**
2. **Intervenant**
3. **Étudiant**

Chaque onglet présente un bouton **Se connecter**, centré horizontalement et
verticalement dans son contenu. Le bouton permet à l'utilisateur de démarrer la
connexion avec le rôle correspondant à l'onglet.

## Page étudiant

- **Feuille d'émargement** : afficher si l'étudiant a signé ou non.
- **Émargement** : proposer deux onglets :
  - **Signature** : permettre de signer, y compris sur un écran tactile, avec
    les boutons **Sauvegarder** et **Effacer**.
  - **QR code** : afficher le QR code que l'étudiant doit scanner pour signer.
- **Messages** : afficher les messages générés automatiquement lorsque
  l'étudiant est absent.
- **Session** : afficher le nom de la formation, la date et l'heure, ainsi que
  la salle.
- **Calendrier** : afficher les cours passés, en cours et à venir. En
  sélectionnant un cours, l'étudiant peut voir s'il a signé la feuille
  d'émargement.

## Page intervenant

- **Classe** : afficher la classe de l'intervenant.
- **Étudiants** : afficher la liste des étudiants de sa classe.
- **Feuille de présence** : afficher la liste des étudiants et leur statut
  (**présent**, **absent** ou **en retard**). Permettre d'afficher ou d'envoyer
  le QR code, ou d'ouvrir une fenêtre de signature pour les étudiants. Ajouter
  un bouton pour valider les statuts de présence, d'absence et de retard.
- **Émargement** : proposer un onglet de signature pour l'intervenant, avec les
  boutons **Sauvegarder** et **Effacer**.
- **Session** : afficher le nom de la formation, la date et l'heure, ainsi que
  la salle.
- **Calendrier** : afficher les cours passés, en cours et à venir, le nom de la
  salle et le statut de signature de la feuille d'émargement.

## Page admin

- **Listes** : afficher la liste des intervenants, des étudiants et des classes.
- **Feuilles d'émargement** : afficher la feuille de chaque salle et permettre
  de modifier le statut des étudiants (**présent**, **absent** ou **en
  retard**). Afficher également si l'intervenant a signé et les commentaires
  laissés dans la colonne de chaque étudiant.
- **Session** : afficher le nom de la formation, le nom de l'intervenant, la
  date et l'heure, ainsi que la salle.
- **Historique** : consulter les présences, absences et retards des étudiants
  ainsi que ceux des intervenants.
- **Calendrier des promotions** : consulter les cours passés et à venir par
  promotion (par exemple BTS ou Master), avec le nom de la formation et celui
  de l'intervenant.

## Structure cible de l'application

L'arborescence suivante est une organisation cible pour développer les pages
métier. Les dossiers `components/`, `pages/`, `services/` et `styles/` sont à
créer dans `client/src/` au fur et à mesure de l'implémentation.

```text
client/
└── src/
    ├── assets/             images, icônes et autres ressources
    ├── components/         composants réutilisables : émargement, QR code, calendrier
    ├── pages/              pages d'accueil, étudiant, intervenant et admin
    ├── services/           appels à l'API et accès aux données
    ├── styles/             styles CSS globaux et variables CSS
    ├── App.tsx             composition principale de l'application
    └── main.tsx            point d'entrée React
```

Chaque composant d'interface doit être placé dans un fichier dédié. Les pages
composent les composants nécessaires, et les services regroupent les échanges
avec l'API. Les styles visuels sont écrits en CSS, avec les couleurs définies
dans des variables CSS.

Le choix de l'outil de build, du routeur et des fichiers de configuration reste
à définir lors de la mise en place du code applicatif.

## Documents associés

- [Conventions front-end](../front/conventions.md)
- [Règles du front-end](../front/regles.md)
- [Règles de style](../style/règles.md)
- [Tests unitaires](../test/tests-unitaires.md)
