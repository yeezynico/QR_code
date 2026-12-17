# Front-end QR_code

Application React + TypeScript du projet d’émargement, construite avec Vite.

## Développement

Depuis la racine du dépôt, lance le projet complet avec Docker :

```bash
docker compose up --build
```

Le front est disponible sur `http://localhost:5173`. Les requêtes `/api` sont
redirigées vers le serveur Express par Vite.

Pour travailler uniquement sur le front :

```bash
cd client
npm install
npm run dev
```

Le serveur API doit alors être lancé séparément sur `http://localhost:3000`.

## Vérifications

```bash
npm run build
npm run lint
npm test
```

Les appels API utilisent les routes documentées dans `IA/back/api.md`. Les
fonctions dont le droit ou le contrat n’est pas encore défini sont signalées
dans l’interface et ne simulent pas une sauvegarde.
