import type { Request, Response } from 'express';
import bcrypt from 'bcrypt';
import * as usersModel from '../models/users.model.js';
import { HttpError, getBody, getId } from '../middlewares/errorHandler.js';

// Routes /api/users : vérifie les données, appelle le model, renvoie la réponse.
// Droits : IA/back/droits-par-role.md

// GET /api/users → admin : tous, teacher : les étudiants de sa classe
export async function list(_req: Request, res: Response) {
  const me = res.locals.user;

  if (me.role === 'admin') {
    res.status(200).json(await usersModel.findAll());
  } else {
    res.status(200).json(await usersModel.findStudentsByClass(me.class_id));
  }
}

// GET /api/users/:id
export async function getOne(req: Request, res: Response) {
  const user = await usersModel.findById(getId(req));
  if (!user) throw new HttpError(404, 'Utilisateur introuvable');

  res.status(200).json(user);
}

// POST /api/users
export async function create(req: Request, res: Response) {
  const body = getBody(req, FIELDS);
  if (body.role === 'admin') {
    throw new HttpError(403, "La création d'un compte admin n'est pas encore autorisée");
  }
  const user = checkUser(body, true);

  try {
    const created = await usersModel.create({ ...user, password_hash: await bcrypt.hash(body.password, 10) });
    res.status(201).json(created);
  } catch (err) {
    throw dbError(err);
  }
}

// PATCH /api/users/:id : seuls les champs envoyés changent
export async function update(req: Request, res: Response) {
  const id = getId(req);
  const body = getBody(req, FIELDS);
  if (Object.keys(body).length === 0) throw new HttpError(400, 'Aucun champ à modifier');

  const existing = await usersModel.findById(id);
  if (!existing) throw new HttpError(404, 'Utilisateur introuvable');

  if (body.role === 'admin' && existing.role !== 'admin') {
    throw new HttpError(403, "Passer un utilisateur en admin n'est pas encore autorisé");
  }

  // On vérifie l'utilisateur complet : ancien + champs modifiés
  const user = checkUser({ ...existing, ...body }, false);
  const passwordHash = body.password ? await bcrypt.hash(body.password, 10) : null;

  try {
    const updated = await usersModel.update(id, { ...user, password_hash: passwordHash });
    if (!updated) throw new HttpError(404, 'Utilisateur introuvable');
    res.status(200).json(updated);
  } catch (err) {
    throw dbError(err);
  }
}

// DELETE /api/users/:id : un admin peut supprimer n'importe quel compte
export async function remove(req: Request, res: Response) {
  const deleted = await usersModel.remove(getId(req));
  if (!deleted) throw new HttpError(404, 'Utilisateur introuvable');

  res.status(204).end();
}

// ---------- Vérifications ----------

const FIELDS = ['last_name', 'first_name', 'email', 'password', 'role', 'class_id'];

// Règles du mot de passe : 8 caractères minimum, 72 octets maximum.
// Aussi utilisé par POST /api/auth/reset-password (auth.controller.ts).
export function checkPassword(password: unknown): asserts password is string {
  if (typeof password !== 'string' || password.length < 8) {
    throw new HttpError(400, 'Le mot de passe doit contenir au moins 8 caractères');
  }
  // bcrypt ignore ce qui dépasse 72 octets
  if (Buffer.byteLength(password) > 72) {
    throw new HttpError(400, 'Le mot de passe ne doit pas dépasser 72 octets');
  }
}

// Vérifie chaque champ et renvoie l'utilisateur nettoyé (sans le mot de passe)
function checkUser(data: any, passwordRequired: boolean) {
  const required = passwordRequired ? ['last_name', 'first_name', 'email', 'password', 'role'] : ['last_name', 'first_name', 'email', 'role'];
  for (const field of required) {
    if (data[field] === undefined) throw new HttpError(400, `Champ obligatoire manquant : ${field}`);
  }

  for (const field of ['last_name', 'first_name']) {
    if (typeof data[field] !== 'string' || data[field].trim() === '') {
      throw new HttpError(400, `${field} doit être un texte non vide`);
    }
  }

  if (typeof data.email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email.trim())) {
    throw new HttpError(400, 'email invalide');
  }

  if (data.password !== undefined) checkPassword(data.password);

  if (!['admin', 'teacher', 'student'].includes(data.role)) {
    throw new HttpError(400, 'role doit valoir admin, teacher ou student');
  }

  const classId = data.class_id ?? null;
  if (classId !== null && !(Number.isInteger(classId) && classId > 0)) {
    throw new HttpError(400, 'class_id doit être un entier positif ou null');
  }
  // Même règle que dans db/init.sql : un admin n'a pas de classe, les autres en ont une
  if (data.role === 'admin' && classId !== null) {
    throw new HttpError(400, "Un admin n'a pas de classe : class_id doit être null");
  }
  if (data.role !== 'admin' && classId === null) {
    throw new HttpError(400, `class_id est obligatoire pour un ${data.role}`);
  }

  return {
    last_name: data.last_name.trim(),
    first_name: data.first_name.trim(),
    email: data.email.trim().toLowerCase(),
    role: data.role,
    class_id: classId,
  };
}

// Erreurs PostgreSQL connues → erreur HTTP
function dbError(err: any) {
  if (err.code === '23505') return new HttpError(409, 'Cet email est déjà utilisé');
  if (err.code === '23503') return new HttpError(400, "La classe indiquée (class_id) n'existe pas");
  return err;
}
