import type { NextFunction, Request, Response } from 'express';

// Erreur avec un code HTTP. Exemple : throw new HttpError(404, 'Utilisateur introuvable')
export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

// Route inconnue → 404
export function notFound(_req: Request, _res: Response, next: NextFunction) {
  next(new HttpError(404, 'Route introuvable'));
}

// Toute erreur devient une réponse { "error": "message" }
export function errorHandler(err: any, _req: Request, res: Response, _next: NextFunction) {
  let status = 500;
  let message = 'Erreur interne du serveur';

  if (err instanceof HttpError) {
    status = err.status;
    message = err.message;
  } else if (err.type === 'entity.parse.failed') {
    status = 400;
    message = "Le corps de la requête n'est pas un JSON valide";
  } else {
    console.error(err); // erreur imprévue : le détail va dans les logs, pas dans la réponse
  }

  res.locals.errorMessage = message; // pour le logger
  res.status(status).json({ error: message });
}
