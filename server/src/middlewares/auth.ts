import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import * as usersModel from '../models/users.model.js';
import type { Role, User } from '../models/users.model.js';
import { HttpError } from './errorHandler.js';

// Vérifie que l'utilisateur est connecté.
// Le front envoie l'en-tête : Authorization: Bearer <token>
// L'utilisateur connecté est rangé dans res.locals.user.
export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    throw new HttpError(401, 'Non connecté : token manquant');
  }

  res.locals.user = await authenticate(header.slice(7));
  next();
}

// Vérifie un token JWT et renvoie l'utilisateur, relu en base.
// Utilisé par requireAuth (API) et par la connexion Socket.io (src/socket.ts).
// Le token contient l'id de l'utilisateur dans "sub".
export async function authenticate(token: string): Promise<User> {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET manquant dans le .env'); // erreur du serveur → 500
  }

  let userId: number;
  try {
    const payload = jwt.verify(token, secret, { algorithms: ['HS256'] });
    userId = Number(payload.sub);
  } catch {
    throw new HttpError(401, 'Token invalide ou expiré');
  }

  const user = await usersModel.findById(userId);
  if (!user) {
    throw new HttpError(401, "Non connecté : l'utilisateur du token n'existe plus");
  }
  return user;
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
