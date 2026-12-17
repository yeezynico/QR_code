import type { Request, Response } from 'express';
import { randomBytes } from 'node:crypto';
import * as qrCodesModel from '../models/qr-codes.model.js';
import * as attendancesModel from '../models/attendances.model.js';
import { getSessionFor } from './sessions.controller.js';

// Route /api/sessions/:id/qr-code : droits dans IA/back/droits-par-role.md

// Un QR code est valable 5 minutes (IA/back/SQL/schema-base-de-donnees.md)
const QR_CODE_VALIDITY_SECONDS = 5 * 60;

// GET /api/sessions/:id/qr-code → teacher (ses sessions)
// Renvoie le QR code encore valide, ou en crée un nouveau.
// Lancer le QR code crée une présence « pas signé » pour chaque étudiant de la classe.
export async function getForSession(req: Request, res: Response) {
  const session = await getSessionFor(req, res);

  await attendancesModel.createNotSignedForClass(session.id, session.class_id);

  let qrCode = await qrCodesModel.findValidBySession(session.id);
  if (!qrCode) {
    // Valeur aléatoire impossible à deviner, lisible dans une URL
    const token = randomBytes(32).toString('base64url');
    qrCode = await qrCodesModel.create(session.id, token, QR_CODE_VALIDITY_SECONDS);
  }

  res.status(200).json({ session_id: qrCode.session_id, token: qrCode.token, expires_at: qrCode.expires_at });
}
