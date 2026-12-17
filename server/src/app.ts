import express from 'express';
import cors from 'cors';
import { logger } from './middlewares/logger.js';
import { errorHandler, notFound } from './middlewares/errorHandler.js';
import authRoutes from './routes/auth.routes.js';
import usersRoutes from './routes/users.routes.js';
import classesRoutes from './routes/classes.routes.js';
import sessionsRoutes from './routes/sessions.routes.js';
import attendancesRoutes from './routes/attendances.routes.js';

// L'application Express est séparée de index.ts (qui lance le serveur)
// pour que les tests puissent l'appeler sans ouvrir de port.
export const app = express();

// Une ligne de log par requête (méthode, route, code HTTP, durée)
app.use(logger);

// CORS : seul le front a le droit d'appeler l'API depuis un navigateur.
// CORS_ORIGIN = une ou plusieurs adresses séparées par des virgules (ex. l'URL Vercel en ligne).
// Par défaut : le front Vite en local. Pas de cookies : le token passe dans l'en-tête Authorization.
app.use(
  cors({
    origin: (origin, callback) => {
      const allowed = (process.env.CORS_ORIGIN ?? 'http://localhost:5173').split(',').map((o) => o.trim());
      // Pas d'en-tête Origin (curl, tests, même domaine) : rien à vérifier
      callback(null, !origin || allowed.includes(origin));
    },
    methods: ['GET', 'POST', 'PATCH', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  }),
);

app.use(express.json());

// Route de test : vérifie que le back répond.
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api/auth', authRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/classes', classesRoutes);
app.use('/api/sessions', sessionsRoutes);
app.use('/api/attendances', attendancesRoutes);

// Toujours en dernier : route inconnue (404), puis gestion des erreurs
app.use(notFound);
app.use(errorHandler);
