import { createServer } from 'node:http';
import { app } from './app.js';
import { createSocketServer } from './socket.js';
import { createMissingTables } from './models/schema.js';

const port = Number(process.env.PORT ?? 3000);

// Avant d'ouvrir le serveur : crée les tables qui manquent dans la base (db/init.sql).
// Au tout premier lancement, PostgreSQL peut mettre quelques secondes à accepter les connexions :
// on réessaie 10 fois, toutes les 2 secondes, avant d'abandonner.
for (let attempt = 1; ; attempt++) {
  try {
    await createMissingTables();
    console.log('Base de données prête : tables vérifiées');
    break;
  } catch (err) {
    if (attempt === 10) {
      console.error('Impossible de préparer la base de données (DATABASE_URL, conteneur db lancé ?) :', err);
      process.exit(1);
    }
    console.warn(`Base de données pas encore prête (essai ${attempt}/10), nouvel essai dans 2 s`);
    await new Promise((resolve) => setTimeout(resolve, 2000));
  }
}

// Un seul serveur HTTP pour l'API Express et Socket.io (même port)
const server = createServer(app);
createSocketServer(server);

server.listen(port, () => {
  console.log(`Server démarré sur http://localhost:${port}`);
});
