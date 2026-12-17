import cors from 'cors';

// CORS : seul le front a le droit d'appeler le back depuis un navigateur (API et Socket.io).
// CORS_ORIGIN = une ou plusieurs adresses séparées par des virgules (ex. l'URL Vercel en ligne).
// Par défaut : le front Vite en local. Pas de cookies : le token passe dans l'en-tête Authorization.
export function isAllowedOrigin(origin: string | undefined) {
  // Pas d'en-tête Origin (curl, tests, même domaine) : rien à vérifier
  if (!origin) return true;
  const allowed = (process.env.CORS_ORIGIN ?? 'http://localhost:5173').split(',').map((o) => o.trim());
  return allowed.includes(origin);
}

// Le middleware CORS de l'API Express
export const corsMiddleware = cors({
  origin: (origin, callback) => callback(null, isAllowedOrigin(origin)),
  methods: ['GET', 'POST', 'PATCH', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization'],
});
