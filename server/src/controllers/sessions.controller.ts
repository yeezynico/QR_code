import type { Request, Response } from 'express';
import * as sessionsModel from '../models/sessions.model.js';
import type { Session } from '../models/sessions.model.js';
import { HttpError } from '../middlewares/errorHandler.js';

// Routes /api/sessions : vérifie les données, appelle le model, renvoie la réponse.
// Droits : IA/back/droits-par-role.md
// L'admin consulte les sessions mais ne les crée, modifie ni supprime jamais (décidé le 2026-12-17).

// GET /api/sessions → admin : toutes, teacher : les siennes, student : celles de sa classe
export async function list(_req: Request, res: Response) {
  const me = res.locals.user;

  if (me.role === 'admin') {
    res.status(200).json(await sessionsModel.findAll());
  } else if (me.role === 'teacher') {
    res.status(200).json(await sessionsModel.findByTeacher(me.id));
  } else {
    res.status(200).json(await sessionsModel.findByClass(me.class_id));
  }
}

// GET /api/sessions/:id → admin, teacher (les siennes)
export async function getOne(req: Request, res: Response) {
  res.status(200).json(await getSessionFor(req, res));
}

// POST /api/sessions → teacher, pour sa classe
export async function create(req: Request, res: Response) {
  const me = res.locals.user;
  const body = getBody(req);
  const data = checkSession(body);

  const created = await sessionsModel.create({ ...data, teacher_id: me.id, class_id: me.class_id });
  res.status(201).json(created);
}

// PATCH /api/sessions/:id → teacher (les siennes) : seuls les champs envoyés changent
export async function update(req: Request, res: Response) {
  const body = getBody(req);
  if (Object.keys(body).length === 0) throw new HttpError(400, 'Aucun champ à modifier');

  const existing = await getSessionFor(req, res);
  // On vérifie la session complète : ancienne + champs modifiés
  const data = checkSession({ ...existing, ...body });

  const updated = await sessionsModel.update(existing.id, data);
  if (!updated) throw new HttpError(404, 'Session introuvable');
  res.status(200).json(updated);
}

// DELETE /api/sessions/:id → teacher (les siennes)
export async function remove(req: Request, res: Response) {
  const session = await getSessionFor(req, res);

  const deleted = await sessionsModel.remove(session.id);
  if (!deleted) throw new HttpError(404, 'Session introuvable');
  res.status(204).end();
}

// ---------- Vérifications (aussi utilisées par les routes QR code et présences) ----------

// Lit la session de l'URL (/:id) : 400 si id invalide, 404 si elle n'existe pas,
// 403 si l'utilisateur est un teacher et que ce n'est pas sa session.
export async function getSessionFor(req: Request, res: Response): Promise<Session> {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) throw new HttpError(400, "L'id doit être un entier positif");

  const session = await sessionsModel.findById(id);
  if (!session) throw new HttpError(404, 'Session introuvable');

  const me = res.locals.user;
  if (me.role === 'teacher' && session.teacher_id !== me.id) {
    throw new HttpError(403, "Accès refusé : cette session n'est pas la vôtre");
  }
  return session;
}

// teacher_id et class_id ne sont jamais envoyés : ils viennent de l'intervenant connecté
const FIELDS = ['subject', 'start_at', 'end_at'];

function getBody(req: Request) {
  const body = req.body ?? {};
  for (const key of Object.keys(body)) {
    if (!FIELDS.includes(key)) throw new HttpError(400, `Champ non autorisé : ${key}`);
  }
  return body;
}

// Vérifie chaque champ et renvoie la session nettoyée
function checkSession(data: any) {
  for (const field of FIELDS) {
    if (data[field] === undefined) throw new HttpError(400, `Champ obligatoire manquant : ${field}`);
  }

  if (typeof data.subject !== 'string' || data.subject.trim() === '') {
    throw new HttpError(400, 'subject doit être un texte non vide');
  }

  const startAt = toDate(data.start_at, 'start_at');
  const endAt = toDate(data.end_at, 'end_at');
  // Même règle que dans db/init.sql
  if (endAt <= startAt) throw new HttpError(400, 'end_at doit être après start_at');

  return { subject: data.subject.trim(), start_at: startAt, end_at: endAt };
}

// Accepte une date ISO (ex. "2026-12-16T09:00:00Z") ou une Date venant de la base
function toDate(value: unknown, field: string) {
  const date = value instanceof Date ? value : typeof value === 'string' ? new Date(value) : null;
  if (!date || Number.isNaN(date.getTime())) throw new HttpError(400, `${field} doit être une date valide`);
  return date;
}
