import * as sessionsModel from '../models/sessions.model.js';
import type { User } from '../models/users.model.js';
import { HttpError } from '../middlewares/errorHandler.js';

// Temps réel (Socket.io) : qui a le droit de suivre une session en direct.
// Décidé le 2026-12-17 : le teacher pour ses sessions, l'admin pour toutes, jamais un student
// (un étudiant ne voit pas si un autre a signé). Voir IA/back/temps-reel.md.

// Nom de la « room » Socket.io d'une session : tous ceux qui la suivent y sont
export function sessionRoom(sessionId: number) {
  return `session:${sessionId}`;
}

// Vérifie que l'utilisateur peut suivre la session, et renvoie son id.
// Mêmes erreurs que l'API : 400 id invalide, 403 pas le droit, 404 session introuvable.
export async function checkCanFollowSession(user: User, rawSessionId: unknown): Promise<number> {
  const sessionId = Number(rawSessionId);
  if (!Number.isInteger(sessionId) || sessionId <= 0 || sessionId > 2147483647) {
    throw new HttpError(400, "L'id de la session doit être un entier positif");
  }

  if (user.role === 'student') {
    throw new HttpError(403, 'Accès refusé : rôle student non autorisé');
  }

  const session = await sessionsModel.findById(sessionId);
  if (!session) throw new HttpError(404, 'Session introuvable');

  if (user.role === 'teacher' && session.teacher_id !== user.id) {
    throw new HttpError(403, "Accès refusé : cette session n'est pas la vôtre");
  }
  return sessionId;
}
