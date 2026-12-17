import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import * as usersModel from '../src/models/users.model.js';
import * as sessionsModel from '../src/models/sessions.model.js';
import type { Session } from '../src/models/sessions.model.js';
import { app } from '../src/app.js';
import { ADMIN, STUDENT, TEACHER, TEST_JWT_SECRET, bearer, fakeUsers } from './helpers.js';

// La base de données n'est jamais appelée : les models sont simulés
vi.mock('../src/models/users.model.js', () => ({ findById: vi.fn() }));
vi.mock('../src/models/sessions.model.js', () => ({
  findAll: vi.fn(),
  findByTeacher: vi.fn(),
  findByClass: vi.fn(),
  findById: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  remove: vi.fn(),
}));

const users = vi.mocked(usersModel);
const model = vi.mocked(sessionsModel);

// Session 45 : celle du teacher 2 (classe 10) ; session 46 : celle d'un autre intervenant
const fakeSessions: Record<number, Session> = {
  45: {
    id: 45,
    subject: 'React',
    teacher_id: TEACHER,
    class_id: 10,
    start_at: new Date('2026-12-16T09:00:00Z'),
    end_at: new Date('2026-12-16T12:00:00Z'),
  },
  46: {
    id: 46,
    subject: 'SQL',
    teacher_id: 99,
    class_id: 11,
    start_at: new Date('2026-12-16T13:00:00Z'),
    end_at: new Date('2026-12-16T17:00:00Z'),
  },
};

const validSession = { subject: '  Node.js ', start_at: '2026-12-18T09:00:00Z', end_at: '2026-12-18T12:00:00Z' };

beforeEach(() => {
  process.env.JWT_SECRET = TEST_JWT_SECRET;
  users.findById.mockImplementation(async (id: number) => fakeUsers[id] ?? null);
  model.findById.mockImplementation(async (id: number) => fakeSessions[id] ?? null);
  vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  vi.clearAllMocks();
  vi.restoreAllMocks();
});

describe('GET /api/sessions', () => {
  it('doit renvoyer 401 sans token', async () => {
    const res = await request(app).get('/api/sessions');

    expect(res.status).toBe(401);
  });

  it('doit renvoyer toutes les sessions pour un admin', async () => {
    model.findAll.mockResolvedValue(Object.values(fakeSessions));

    const res = await request(app).get('/api/sessions').set('Authorization', bearer(ADMIN));

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(2);
    expect(model.findAll).toHaveBeenCalled();
  });

  it('doit renvoyer uniquement ses sessions pour un teacher', async () => {
    model.findByTeacher.mockResolvedValue([fakeSessions[45]]);

    const res = await request(app).get('/api/sessions').set('Authorization', bearer(TEACHER));

    expect(res.status).toBe(200);
    expect(model.findByTeacher).toHaveBeenCalledWith(TEACHER);
    expect(model.findAll).not.toHaveBeenCalled();
  });

  it('doit renvoyer les sessions de sa classe pour un student', async () => {
    model.findByClass.mockResolvedValue([fakeSessions[45]]);

    const res = await request(app).get('/api/sessions').set('Authorization', bearer(STUDENT));

    expect(res.status).toBe(200);
    expect(model.findByClass).toHaveBeenCalledWith(10);
    expect(model.findAll).not.toHaveBeenCalled();
  });

  it('doit renvoyer 500 si la base de données est en erreur', async () => {
    model.findAll.mockRejectedValue(new Error('connexion perdue'));

    const res = await request(app).get('/api/sessions').set('Authorization', bearer(ADMIN));

    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: 'Erreur interne du serveur' });
  });
});

describe('GET /api/sessions/:id', () => {
  it("doit renvoyer n'importe quelle session pour un admin", async () => {
    const res = await request(app).get('/api/sessions/46').set('Authorization', bearer(ADMIN));

    expect(res.status).toBe(200);
    expect(res.body.id).toBe(46);
  });

  it('doit renvoyer sa session pour un teacher', async () => {
    const res = await request(app).get('/api/sessions/45').set('Authorization', bearer(TEACHER));

    expect(res.status).toBe(200);
    expect(res.body.subject).toBe('React');
  });

  it("doit renvoyer 403 pour un teacher si ce n'est pas sa session", async () => {
    const res = await request(app).get('/api/sessions/46').set('Authorization', bearer(TEACHER));

    expect(res.status).toBe(403);
    expect(res.body).toEqual({ error: "Accès refusé : cette session n'est pas la vôtre" });
  });

  it('doit renvoyer 403 pour un student', async () => {
    const res = await request(app).get('/api/sessions/45').set('Authorization', bearer(STUDENT));

    expect(res.status).toBe(403);
  });

  it("doit renvoyer 404 si la session n'existe pas", async () => {
    const res = await request(app).get('/api/sessions/999').set('Authorization', bearer(ADMIN));

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: 'Session introuvable' });
  });

  it("doit renvoyer 400 si l'id n'est pas un entier positif", async () => {
    const res = await request(app).get('/api/sessions/abc').set('Authorization', bearer(ADMIN));

    expect(res.status).toBe(400);
  });

  it("doit renvoyer 400 (et pas 500) si l'id dépasse ce que la base accepte", async () => {
    const res = await request(app).get('/api/sessions/99999999999').set('Authorization', bearer(ADMIN));

    expect(res.status).toBe(400);
    expect(model.findById).not.toHaveBeenCalled();
  });
});

describe('POST /api/sessions', () => {
  it('doit créer la session pour la classe du teacher connecté', async () => {
    model.create.mockImplementation(async (row) => ({ id: 47, ...row }));

    const res = await request(app).post('/api/sessions').set('Authorization', bearer(TEACHER)).send(validSession);

    expect(res.status).toBe(201);
    expect(model.create).toHaveBeenCalledWith({
      subject: 'Node.js',
      teacher_id: TEACHER,
      class_id: 10,
      start_at: new Date('2026-12-18T09:00:00Z'),
      end_at: new Date('2026-12-18T12:00:00Z'),
    });
  });

  it('doit renvoyer 403 pour un admin', async () => {
    const res = await request(app).post('/api/sessions').set('Authorization', bearer(ADMIN)).send(validSession);

    expect(res.status).toBe(403);
    expect(model.create).not.toHaveBeenCalled();
  });

  it('doit renvoyer 403 pour un student', async () => {
    const res = await request(app).post('/api/sessions').set('Authorization', bearer(STUDENT)).send(validSession);

    expect(res.status).toBe(403);
  });

  it('doit renvoyer 400 si un teacher essaie de choisir la classe', async () => {
    const res = await request(app)
      .post('/api/sessions')
      .set('Authorization', bearer(TEACHER))
      .send({ ...validSession, class_id: 11 });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'Champ non autorisé : class_id' });
  });

  it('doit renvoyer 400 si un champ obligatoire manque', async () => {
    const res = await request(app)
      .post('/api/sessions')
      .set('Authorization', bearer(TEACHER))
      .send({ subject: 'React', start_at: '2026-12-18T09:00:00Z' });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'Champ obligatoire manquant : end_at' });
  });

  it('doit renvoyer 400 si le sujet est vide', async () => {
    const res = await request(app)
      .post('/api/sessions')
      .set('Authorization', bearer(TEACHER))
      .send({ ...validSession, subject: '   ' });

    expect(res.status).toBe(400);
  });

  it("doit renvoyer 400 si la date n'est pas valide", async () => {
    const res = await request(app)
      .post('/api/sessions')
      .set('Authorization', bearer(TEACHER))
      .send({ ...validSession, start_at: 'demain' });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'start_at doit être une date valide' });
  });

  it('doit renvoyer 400 si la fin est avant ou égale au début', async () => {
    const res = await request(app)
      .post('/api/sessions')
      .set('Authorization', bearer(TEACHER))
      .send({ ...validSession, end_at: validSession.start_at });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'end_at doit être après start_at' });
  });
});

describe('PATCH /api/sessions/:id', () => {
  it('doit modifier le sujet de sa session pour un teacher', async () => {
    model.update.mockImplementation(async (id, row) => ({ ...fakeSessions[id], ...row }));

    const res = await request(app)
      .patch('/api/sessions/45')
      .set('Authorization', bearer(TEACHER))
      .send({ subject: 'React avancé' });

    expect(res.status).toBe(200);
    expect(res.body.subject).toBe('React avancé');
    expect(model.update).toHaveBeenCalledWith(45, {
      subject: 'React avancé',
      start_at: fakeSessions[45].start_at,
      end_at: fakeSessions[45].end_at,
    });
  });

  it("doit renvoyer 403 pour un teacher si ce n'est pas sa session", async () => {
    const res = await request(app)
      .patch('/api/sessions/46')
      .set('Authorization', bearer(TEACHER))
      .send({ subject: 'X' });

    expect(res.status).toBe(403);
    expect(model.update).not.toHaveBeenCalled();
  });

  it('doit renvoyer 403 pour un admin', async () => {
    const res = await request(app).patch('/api/sessions/45').set('Authorization', bearer(ADMIN)).send({ subject: 'X' });

    expect(res.status).toBe(403);
  });

  it('doit renvoyer 400 si la nouvelle fin est avant le début existant', async () => {
    const res = await request(app)
      .patch('/api/sessions/45')
      .set('Authorization', bearer(TEACHER))
      .send({ end_at: '2026-12-16T08:00:00Z' });

    expect(res.status).toBe(400);
  });

  it('doit renvoyer 400 si aucun champ n’est envoyé', async () => {
    const res = await request(app).patch('/api/sessions/45').set('Authorization', bearer(TEACHER)).send({});

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'Aucun champ à modifier' });
  });

  it("doit renvoyer 404 si la session n'existe pas", async () => {
    const res = await request(app)
      .patch('/api/sessions/999')
      .set('Authorization', bearer(TEACHER))
      .send({ subject: 'X' });

    expect(res.status).toBe(404);
  });
});

describe('DELETE /api/sessions/:id', () => {
  it('doit supprimer sa session pour un teacher', async () => {
    model.remove.mockResolvedValue(true);

    const res = await request(app).delete('/api/sessions/45').set('Authorization', bearer(TEACHER));

    expect(res.status).toBe(204);
    expect(model.remove).toHaveBeenCalledWith(45);
  });

  it("doit renvoyer 403 pour un teacher si ce n'est pas sa session", async () => {
    const res = await request(app).delete('/api/sessions/46').set('Authorization', bearer(TEACHER));

    expect(res.status).toBe(403);
    expect(model.remove).not.toHaveBeenCalled();
  });

  it('doit renvoyer 403 pour un admin', async () => {
    const res = await request(app).delete('/api/sessions/45').set('Authorization', bearer(ADMIN));

    expect(res.status).toBe(403);
  });

  it('doit renvoyer 403 pour un student', async () => {
    const res = await request(app).delete('/api/sessions/45').set('Authorization', bearer(STUDENT));

    expect(res.status).toBe(403);
  });

  it("doit renvoyer 404 si la session n'existe pas", async () => {
    const res = await request(app).delete('/api/sessions/999').set('Authorization', bearer(TEACHER));

    expect(res.status).toBe(404);
  });
});
