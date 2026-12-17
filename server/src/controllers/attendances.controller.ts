import type { Request, Response } from 'express';
import * as attendancesModel from '../models/attendances.model.js';
import * as qrCodesModel from '../models/qr-codes.model.js';
import { HttpError } from '../middlewares/errorHandler.js';
import { getSessionFor } from './sessions.controller.js';
import { emitToSession } from '../socket.js';

// Routes des présences : droits dans IA/back/droits-par-role.md
// Un étudiant ne voit que ses propres présences, jamais celles des autres.

// POST /api/attendances → student : signer après avoir scanné le QR code
export async function sign(req: Request, res: Response) {
  const me = res.locals.user;
  const { token } = req.body ?? {};
  if (typeof token !== 'string' || token.trim() === '') {
    throw new HttpError(400, 'Le token du QR code est obligatoire');
  }

  const qrCode = await qrCodesModel.findValidByToken(token.trim());
  if (!qrCode) throw new HttpError(404, 'QR code inconnu ou expiré');

  if (qrCode.class_id !== me.class_id) {
    throw new HttpError(403, "Accès refusé : cette session n'est pas celle de votre classe");
  }

  const attendance = await attendancesModel.sign(qrCode.session_id, me.id);
  if (!attendance) throw new HttpError(409, 'Vous avez déjà signé pour cette session');

  // En direct : le prof et l'admin qui suivent la session voient la signature arriver.
  // Même format qu'une ligne de la feuille d'émargement (GET /api/sessions/:id/attendances).
  emitToSession(qrCode.session_id, 'attendance:signed', {
    ...attendance,
    last_name: me.last_name,
    first_name: me.first_name,
  });

  res.status(201).json(attendance);
}

// GET /api/sessions/:id/attendances → admin, teacher (ses sessions) : la feuille d'émargement
export async function listForSession(req: Request, res: Response) {
  const session = await getSessionFor(req, res);
  res.status(200).json(await attendancesModel.findBySession(session.id));
}

// GET /api/users/me/attendances → student : son historique
export async function listMine(_req: Request, res: Response) {
  res.status(200).json(await attendancesModel.findByStudent(res.locals.user.id));
}
