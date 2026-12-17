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

// Plus grand nombre accepté par une colonne integer de PostgreSQL
const MAX_DB_INTEGER = 2147483647;

// Lit l'id de l'URL (ex. /api/users/12) : 400 si ce n'est pas un entier positif.
// Uniquement des chiffres (pas "1e2" ni "0x10"), et pas plus grand que ce que la base accepte
// (sinon la requête SQL planterait avec une erreur 500).
export function getId(req: Request) {
  const value = String(req.params.id);
  const id = Number(value);
  if (!/^\d+$/.test(value) || id <= 0 || id > MAX_DB_INTEGER) {
    throw new HttpError(400, "L'id doit être un entier positif");
  }
  return id;
}

// Le corps de la requête, en refusant les champs inconnus (ex. password_hash) : 400
export function getBody(req: Request, allowedFields: string[]) {
  const body = req.body ?? {};
  for (const key of Object.keys(body)) {
    if (!allowedFields.includes(key)) throw new HttpError(400, `Champ non autorisé : ${key}`);
  }
  return body;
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
