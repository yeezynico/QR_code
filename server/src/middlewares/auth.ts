import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import * as usersModel from '../models/users.model.js';
import type { Role } from '../models/users.model.js';
import { HttpError } from './errorHandler.js';

// Vérifie que l'utilisateur est connecté.
// Le front envoie l'en-tête : Authorization: Bearer <token>
// Le token contient l'id de l'utilisateur dans "sub".
// L'utilisateur connecté est rangé dans res.locals.user.
export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    throw new HttpError(401, 'Non connecté : token manquant');
  }

  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET manquant dans le .env'); // erreur du serveur → 500
  }

  let userId: number;
  try {
    const payload = jwt.verify(header.slice(7), secret, { algorithms: ['HS256'] });
    userId = Number(payload.sub);
  } catch {
    throw new HttpError(401, 'Token invalide ou expiré');
  }

  const user = await usersModel.findById(userId);
  if (!user) {
    throw new HttpError(401, "Non connecté : l'utilisateur du token n'existe plus");
  }

  res.locals.user = user;
  next();
}

// Vérifie le rôle. Exemple : requireRole('admin', 'teacher')
export function requireRole(...roles: Role[]) {
  return (_req: Request, res: Response, next: NextFunction) => {
    const role = res.locals.user.role;
    if (!roles.includes(role)) {
      throw new HttpError(403, `Accès refusé : rôle ${role} non autorisé`);
    }
    next();
  };
}
