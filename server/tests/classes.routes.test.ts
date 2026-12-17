import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import * as usersModel from '../src/models/users.model.js';
import * as classesModel from '../src/models/classes.model.js';
import { app } from '../src/app.js';
import { ADMIN, STUDENT, TEACHER, TEST_JWT_SECRET, bearer, fakeUsers } from './helpers.js';

// La base de données n'est jamais appelée : les models sont simulés
vi.mock('../src/models/users.model.js', () => ({ findById: vi.fn() }));
vi.mock('../src/models/classes.model.js', () => ({
  findAll: vi.fn(),
  findById: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  remove: vi.fn(),
}));

const users = vi.mocked(usersModel);
const classes = vi.mocked(classesModel);
const classe10 = { id: 10, name: 'B3 Dev' };

beforeEach(() => {
  process.env.JWT_SECRET = TEST_JWT_SECRET;
  users.findById.mockImplementation(async (id: number) => fakeUsers[id] ?? null);
  vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  vi.clearAllMocks();
  vi.restoreAllMocks();
});

describe('GET /api/classes', () => {
  it('doit renvoyer 200 et toutes les classes pour un admin', async () => {
    classes.findAll.mockResolvedValue([classe10]);

    const res = await request(app).get('/api/classes').set('Authorization', bearer(ADMIN));

    expect(res.status).toBe(200);
    expect(res.body).toEqual([classe10]);
  });

  it('doit renvoyer 403 pour un teacher', async () => {
    const res = await request(app).get('/api/classes').set('Authorization', bearer(TEACHER));

    expect(res.status).toBe(403);
  });

  it('doit renvoyer 401 sans token', async () => {
    const res = await request(app).get('/api/classes');

    expect(res.status).toBe(401);
  });
});

describe('GET /api/classes/:id', () => {
  it("doit renvoyer 200 pour un admin, quelle que soit la classe", async () => {
    classes.findById.mockResolvedValue(classe10);

    const res = await request(app).get('/api/classes/10').set('Authorization', bearer(ADMIN));

    expect(res.status).toBe(200);
  });

  it('doit renvoyer 200 pour un student qui demande sa classe', async () => {
    classes.findById.mockResolvedValue(classe10);

    const res = await request(app).get('/api/classes/10').set('Authorization', bearer(STUDENT));

    expect(res.status).toBe(200);
    expect(res.body).toEqual(classe10);
  });

  it("doit renvoyer 403 pour un teacher qui demande une autre classe", async () => {
    const res = await request(app).get('/api/classes/20').set('Authorization', bearer(TEACHER));

    expect(res.status).toBe(403);
    expect(classes.findById).not.toHaveBeenCalled();
  });

  it("doit renvoyer 404 si la classe n'existe pas", async () => {
    classes.findById.mockResolvedValue(null);

    const res = await request(app).get('/api/classes/99').set('Authorization', bearer(ADMIN));

    expect(res.status).toBe(404);
  });

  it("doit renvoyer 400 si l'id n'est pas un entier", async () => {
    const res = await request(app).get('/api/classes/abc').set('Authorization', bearer(ADMIN));

    expect(res.status).toBe(400);
  });

  it("doit renvoyer 400 (et pas 500) si l'id dépasse ce que la base accepte", async () => {
    const res = await request(app).get('/api/classes/2147483648').set('Authorization', bearer(ADMIN));

    expect(res.status).toBe(400);
    expect(classes.findById).not.toHaveBeenCalled();
  });

  it("doit accepter le plus grand id possible en base", async () => {
    classes.findById.mockResolvedValue(null);

    const res = await request(app).get('/api/classes/2147483647').set('Authorization', bearer(ADMIN));

    expect(res.status).toBe(404);
    expect(classes.findById).toHaveBeenCalledWith(2147483647);
  });

  it.each(['1e2', '0x10', '1.5', '-3', '0'])("doit renvoyer 400 pour l'id %s", async (id) => {
    const res = await request(app).get(`/api/classes/${id}`).set('Authorization', bearer(ADMIN));

    expect(res.status).toBe(400);
    expect(classes.findById).not.toHaveBeenCalled();
  });
});

describe('POST /api/classes', () => {
  it('doit renvoyer 201 et créer la classe pour un admin', async () => {
    classes.create.mockResolvedValue({ id: 11, name: 'B2 Dev' });

    const res = await request(app).post('/api/classes').set('Authorization', bearer(ADMIN)).send({ name: '  B2 Dev ' });

    expect(res.status).toBe(201);
    expect(classes.create).toHaveBeenCalledWith('B2 Dev');
  });

  it('doit renvoyer 403 pour un student', async () => {
    const res = await request(app).post('/api/classes').set('Authorization', bearer(STUDENT)).send({ name: 'X' });

    expect(res.status).toBe(403);
    expect(classes.create).not.toHaveBeenCalled();
  });

  it('doit renvoyer 400 si le nom est vide', async () => {
    const res = await request(app).post('/api/classes').set('Authorization', bearer(ADMIN)).send({ name: '  ' });

    expect(res.status).toBe(400);
  });

  it('doit renvoyer 400 si un champ inconnu est envoyé', async () => {
    const res = await request(app).post('/api/classes').set('Authorization', bearer(ADMIN)).send({ name: 'X', id: 3 });

    expect(res.status).toBe(400);
  });

  it('doit renvoyer 409 si le nom existe déjà', async () => {
    classes.create.mockRejectedValue(Object.assign(new Error('duplicate'), { code: '23505' }));

    const res = await request(app).post('/api/classes').set('Authorization', bearer(ADMIN)).send({ name: 'B3 Dev' });

    expect(res.status).toBe(409);
    expect(res.body).toEqual({ error: 'Une classe porte déjà ce nom' });
  });
});

describe('PATCH /api/classes/:id', () => {
  it('doit renvoyer 200 et renommer la classe pour un admin', async () => {
    classes.update.mockResolvedValue({ id: 10, name: 'B3 Web' });

    const res = await request(app).patch('/api/classes/10').set('Authorization', bearer(ADMIN)).send({ name: 'B3 Web' });

    expect(res.status).toBe(200);
    expect(classes.update).toHaveBeenCalledWith(10, 'B3 Web');
  });

  it('doit renvoyer 403 pour un teacher', async () => {
    const res = await request(app).patch('/api/classes/10').set('Authorization', bearer(TEACHER)).send({ name: 'X' });

    expect(res.status).toBe(403);
  });

  it("doit renvoyer 404 si la classe n'existe pas", async () => {
    classes.update.mockResolvedValue(null);

    const res = await request(app).patch('/api/classes/99').set('Authorization', bearer(ADMIN)).send({ name: 'X' });

    expect(res.status).toBe(404);
  });
});

describe('DELETE /api/classes/:id', () => {
  it('doit renvoyer 204 et supprimer une classe vide pour un admin', async () => {
    classes.remove.mockResolvedValue(true);

    const res = await request(app).delete('/api/classes/10').set('Authorization', bearer(ADMIN));

    expect(res.status).toBe(204);
  });

  it('doit renvoyer 409 si la classe contient encore des utilisateurs ou des sessions', async () => {
    classes.remove.mockRejectedValue(Object.assign(new Error('foreign key'), { code: '23503' }));

    const res = await request(app).delete('/api/classes/10').set('Authorization', bearer(ADMIN));

    expect(res.status).toBe(409);
  });

  it("doit renvoyer 404 si la classe n'existe pas", async () => {
    classes.remove.mockResolvedValue(false);

    const res = await request(app).delete('/api/classes/99').set('Authorization', bearer(ADMIN));

    expect(res.status).toBe(404);
  });

  it('doit renvoyer 403 pour un student', async () => {
    const res = await request(app).delete('/api/classes/10').set('Authorization', bearer(STUDENT));

    expect(res.status).toBe(403);
    expect(classes.remove).not.toHaveBeenCalled();
  });
});
