import type { Request, Response } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { createHash, randomBytes } from 'node:crypto';
import * as usersModel from '../models/users.model.js';
import * as passwordResetsModel from '../models/password-resets.model.js';
import { HttpError, getBody } from '../middlewares/errorHandler.js';
import { checkPassword } from './users.controller.js';
import { sendMail } from '../mail.js';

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

// GET /api/auth/me → 200 : l'utilisateur connecté (sans password_hash)
export async function me(_req: Request, res: Response) {
  res.status(200).json(res.locals.user);
}

// POST /api/auth/logout → 204
// Avec un token JWT, le serveur ne garde rien en mémoire : se déconnecter, c'est
// supprimer le token côté front. Cette route sert à confirmer la déconnexion (et à la loguer).
export async function logout(_req: Request, res: Response) {
  res.status(204).end();
}

// ---------- Mot de passe oublié (voir IA/back/emails.md) ----------

// Le lien reçu par email est valable 30 minutes (décidé le 2026-12-17)
const RESET_VALIDITY_SECONDS = 30 * 60;

// Même réponse que l'email existe ou non : on ne révèle pas quels comptes existent
const FORGOT_PASSWORD_MESSAGE = 'Si un compte existe avec cet email, un lien de réinitialisation vient d’être envoyé.';

// POST /api/auth/forgot-password { email } → 200, toujours le même message
export async function forgotPassword(req: Request, res: Response) {
  const { email } = getBody(req, ['email']);
  if (typeof email !== 'string' || email.trim() === '') {
    throw new HttpError(400, 'Email obligatoire');
  }

  const user = await usersModel.findByEmail(email.trim().toLowerCase());
  if (user) {
    // Jeton aléatoire envoyé par email ; en base, seulement son hash
    const token = randomBytes(32).toString('base64url');
    await passwordResetsModel.create(user.id, hashToken(token), RESET_VALIDITY_SECONDS);

    try {
      await sendMail(resetMail(user, token));
    } catch (err) {
      // On répond quand même 200 : un 500 révélerait que le compte existe.
      // Le détail va dans les logs (jamais le jeton).
      console.error(`[${new Date().toISOString()}] ERROR MAIL mot de passe oublié non envoyé user=${user.id}(${user.role}) -`, (err as Error).message);
    }
  }

  res.status(200).json({ message: FORGOT_PASSWORD_MESSAGE });
}

// POST /api/auth/reset-password { token, password } → 200
export async function resetPassword(req: Request, res: Response) {
  const { token, password } = getBody(req, ['token', 'password']);
  if (typeof token !== 'string' || token.trim() === '') {
    throw new HttpError(400, 'Le jeton de réinitialisation est obligatoire');
  }
  // Le mot de passe est vérifié AVANT d'utiliser le jeton : un mot de passe refusé ne fait pas perdre le lien
  checkPassword(password);

  const userId = await passwordResetsModel.use(hashToken(token.trim()));
  if (!userId) throw new HttpError(400, 'Lien de réinitialisation invalide ou expiré');

  await usersModel.updatePassword(userId, await bcrypt.hash(password, 10));
  await passwordResetsModel.invalidateAllForUser(userId);

  res.status(200).json({ message: 'Mot de passe modifié : vous pouvez vous connecter.' });
}

function hashToken(token: string) {
  return createHash('sha256').update(token).digest('hex');
}

// L'email envoyé, avec le lien vers la page du front qui demande le nouveau mot de passe
function resetMail(user: usersModel.User, token: string) {
  const front = process.env.FRONT_URL ?? 'http://localhost:5173';
  const link = `${front}/reset-password?token=${encodeURIComponent(token)}`;
  const name = escapeHtml(user.first_name);

  return {
    to: user.email,
    subject: 'Réinitialisation de votre mot de passe',
    text:
      `Bonjour ${user.first_name},\n\n` +
      `Pour choisir un nouveau mot de passe, ouvrez ce lien (valable 30 minutes, une seule fois) :\n${link}\n\n` +
      'Si vous n’avez rien demandé, ignorez cet email : votre mot de passe ne change pas.',
    html:
      `<p>Bonjour ${name},</p>` +
      `<p>Pour choisir un nouveau mot de passe, cliquez sur ce lien (valable 30 minutes, une seule fois) :</p>` +
      `<p><a href="${escapeHtml(link)}">Choisir un nouveau mot de passe</a></p>` +
      '<p>Si vous n’avez rien demandé, ignorez cet email : votre mot de passe ne change pas.</p>',
  };
}

// Un prénom comme « <script> » ne doit pas devenir du HTML dans l'email
function escapeHtml(text: string) {
  return text.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}
