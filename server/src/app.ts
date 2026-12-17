import express from 'express';
import { logger } from './middlewares/logger.js';
import { errorHandler, notFound } from './middlewares/errorHandler.js';
import authRoutes from './routes/auth.routes.js';
import usersRoutes from './routes/users.routes.js';

// L'application Express est séparée de index.ts (qui lance le serveur)
// pour que les tests puissent l'appeler sans ouvrir de port.
export const app = express();

// Une ligne de log par requête (méthode, route, code HTTP, durée)
app.use(logger);
app.use(express.json());

// Route de test : vérifie que le back répond.
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api/auth', authRoutes);
app.use('/api/users', usersRoutes);

// Toujours en dernier : route inconnue (404), puis gestion des erreurs
app.use(notFound);
app.use(errorHandler);
