import type { Request, Response } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import * as usersModel from '../models/users.model.js';
import { HttpError } from '../middlewares/errorHandler.js';

// Le token est valable 8 heures (une journée de cours), ensuite il faut se reconnecter
const TOKEN_DURATION = '8h';

// Même message si l'email ou le mot de passe est faux : on ne dit pas lequel des deux est faux
const WRONG_CREDENTIALS = 'Identifiant ou mot de passe incorrect';

// POST /api/auth/login → 200 { token, user }
export async function login(req: Request, res: Response) {
  const { email, password } = req.body ?? {};

  if (typeof email !== 'string' || email.trim() === '' || typeof password !== 'string' || password === '') {
    throw new HttpError(400, 'Email et mot de passe obligatoires');
  }

  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET manquant dans le .env'); // erreur du serveur → 500
  }

  const user = await usersModel.findByEmailWithPassword(email.trim().toLowerCase());
  if (!user) {
    throw new HttpError(401, WRONG_CREDENTIALS);
  }

  const passwordOk = await bcrypt.compare(password, user.password_hash);
  if (!passwordOk) {
    throw new HttpError(401, WRONG_CREDENTIALS);
  }

  const token = jwt.sign({}, secret, { subject: String(user.id), algorithm: 'HS256', expiresIn: TOKEN_DURATION });

  // On retire password_hash avant de renvoyer l'utilisateur
  const { password_hash: _passwordHash, ...userWithoutPassword } = user;
  res.locals.user = userWithoutPassword; // pour que le logger écrive qui s'est connecté
  res.status(200).json({ token, user: userWithoutPassword });
}
