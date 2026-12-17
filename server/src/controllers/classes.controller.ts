import type { Request, Response } from 'express';
import * as classesModel from '../models/classes.model.js';
import { HttpError, getBody, getId } from '../middlewares/errorHandler.js';

// Routes /api/classes. Droits : IA/back/droits-par-role.md

// GET /api/classes → admin
export async function list(_req: Request, res: Response) {
  res.status(200).json(await classesModel.findAll());
}

// GET /api/classes/:id → admin : toutes, teacher et student : leur classe uniquement
export async function getOne(req: Request, res: Response) {
  const id = getId(req);
  const me = res.locals.user;
  if (me.role !== 'admin' && me.class_id !== id) {
    throw new HttpError(403, "Accès refusé : ce n'est pas votre classe");
  }

  const found = await classesModel.findById(id);
  if (!found) throw new HttpError(404, 'Classe introuvable');

  res.status(200).json(found);
}

// POST /api/classes → admin
export async function create(req: Request, res: Response) {
  const name = checkName(getBody(req, ['name']));

  try {
    res.status(201).json(await classesModel.create(name));
  } catch (err) {
    throw dbError(err);
  }
}

// PATCH /api/classes/:id → admin
export async function update(req: Request, res: Response) {
  const id = getId(req);
  const name = checkName(getBody(req, ['name']));

  try {
    const updated = await classesModel.update(id, name);
    if (!updated) throw new HttpError(404, 'Classe introuvable');
    res.status(200).json(updated);
  } catch (err) {
    throw dbError(err);
  }
}

// DELETE /api/classes/:id → admin
export async function remove(req: Request, res: Response) {
  const id = getId(req);

  try {
    const deleted = await classesModel.remove(id);
    if (!deleted) throw new HttpError(404, 'Classe introuvable');
    res.status(204).end();
  } catch (err) {
    throw dbError(err);
  }
}

// ---------- Vérifications ----------

function checkName(body: any): string {
  if (typeof body.name !== 'string' || body.name.trim() === '') {
    throw new HttpError(400, 'name doit être un texte non vide');
  }
  return body.name.trim();
}

// Erreurs PostgreSQL connues → erreur HTTP
function dbError(err: any) {
  if (err.code === '23505') return new HttpError(409, 'Une classe porte déjà ce nom');
  if (err.code === '23503') {
    return new HttpError(409, 'La classe contient encore des utilisateurs ou des sessions : déplacez-les ou supprimez-les avant');
  }
  return err;
}
