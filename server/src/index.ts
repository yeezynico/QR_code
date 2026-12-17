import { createServer } from 'node:http';
import { app } from './app.js';
import { createSocketServer } from './socket.js';

const port = Number(process.env.PORT ?? 3000);

// Un seul serveur HTTP pour l'API Express et Socket.io (même port)
const server = createServer(app);
createSocketServer(server);

server.listen(port, () => {
  console.log(`Server démarré sur http://localhost:${port}`);
});
