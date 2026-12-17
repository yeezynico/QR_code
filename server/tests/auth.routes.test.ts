import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import * as usersModel from '../src/models/users.model.js';
import { app } from '../src/app.js';
import { ADMIN, STUDENT, TEST_JWT_SECRET, bearer, fakeUsers } from './helpers.js';

// La base de données n'est jamais appelée : le model est simulé
vi.mock('../src/models/users.model.js', () => ({
  findAll: vi.fn(),
  findStudentsByClass: vi.fn(),
  findById: vi.fn(),
  findByEmailWithPassword: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  remove: vi.fn(),
}));

// bcrypt simulé : le "hash" d'un mot de passe est hash(<mot de passe>)
vi.mock('bcrypt', () => ({
  default: {
    hash: vi.fn(async (password: string) => `hash(${password})`),
    compare: vi.fn(async (password: string, hash: string) => hash === `hash(${password})`),
  },
}));

const model = vi.mocked(usersModel);

// Faux compte : emma (student), mot de passe "bonmotdepasse"
const emma = { ...fakeUsers[3], password_hash: 'hash(bonmotdepasse)' };

beforeEach(() => {
  process.env.JWT_SECRET = TEST_JWT_SECRET;
  model.findByEmailWithPassword.mockImplementation(async (email: string) => (email === emma.email ? emma : null));
  model.findById.mockImplementation(async (id: number) => fakeUsers[id] ?? null);
  vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  vi.clearAllMocks();
  vi.restoreAllMocks();
});

describe('POST /api/auth/login', () => {
  it("doit renvoyer 200, un token et l'utilisateur sans password_hash", async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'eleve@test.fr', password: 'bonmotdepasse' });

    expect(res.status).toBe(200);
    expect(typeof res.body.token).toBe('string');
    expect(res.body.user).toEqual(fakeUsers[3]);
    expect(res.body.user).not.toHaveProperty('password_hash');
  });

  it("doit créer un token qui contient l'id de l'utilisateur et qui expire dans 8 heures", async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'eleve@test.fr', password: 'bonmotdepasse' });

    const payload = jwt.verify(res.body.token, TEST_JWT_SECRET) as jwt.JwtPayload;
    expect(payload.sub).toBe('3');
    expect(payload.exp! - payload.iat!).toBe(8 * 60 * 60);
  });

  it('doit donner un token utilisable sur les routes protégées', async () => {
    const login = await request(app).post('/api/auth/login').send({ email: 'eleve@test.fr', password: 'bonmotdepasse' });

    // Emma est student : elle est bien reconnue (403 = connectée mais pas le droit, et non 401)
    const res = await request(app).get('/api/users').set('Authorization', `Bearer ${login.body.token}`);

    expect(res.status).toBe(403);
  });

  it("doit accepter l'email avec des majuscules et des espaces", async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: '  Eleve@Test.FR ', password: 'bonmotdepasse' });

    expect(res.status).toBe(200);
  });

  it('doit renvoyer 401 si le mot de passe est faux', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'eleve@test.fr', password: 'mauvais' });

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: 'Identifiant ou mot de passe incorrect' });
  });

  it("doit renvoyer 401 avec le même message si l'email n'existe pas", async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'inconnu@test.fr', password: 'bonmotdepasse' });

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: 'Identifiant ou mot de passe incorrect' });
  });

  it("doit renvoyer 400 si l'email manque", async () => {
    const res = await request(app).post('/api/auth/login').send({ password: 'bonmotdepasse' });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'Email et mot de passe obligatoires' });
  });

  it('doit renvoyer 400 si le mot de passe manque', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'eleve@test.fr' });

    expect(res.status).toBe(400);
  });

  it('doit renvoyer 400 si le corps est vide', async () => {
    const res = await request(app).post('/api/auth/login');

    expect(res.status).toBe(400);
  });

  it("doit renvoyer 400 si l'email n'est pas un texte", async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 123, password: 'bonmotdepasse' });

    expect(res.status).toBe(400);
  });

  it('doit renvoyer 500 si JWT_SECRET est absent', async () => {
    delete process.env.JWT_SECRET;

    const res = await request(app).post('/api/auth/login').send({ email: 'eleve@test.fr', password: 'bonmotdepasse' });

    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: 'Erreur interne du serveur' });
  });
});

describe('Logs du login', () => {
  it('doit écrire une ligne INFO avec qui s’est connecté pour un login réussi', async () => {
    await request(app).post('/api/auth/login').send({ email: 'eleve@test.fr', password: 'bonmotdepasse' });

    expect(console.log).toHaveBeenCalledWith(expect.stringContaining('INFO  POST /api/auth/login 200'));
    expect(console.log).toHaveBeenCalledWith(expect.stringContaining('user=3(student)'));
  });

  it('doit écrire une ligne WARN pour un login raté', async () => {
    await request(app).post('/api/auth/login').send({ email: 'eleve@test.fr', password: 'mauvais' });

    expect(console.warn).toHaveBeenCalledWith(
      expect.stringContaining('POST /api/auth/login 401'),
    );
  });

  it('ne doit jamais écrire le mot de passe ni le token dans les logs', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'eleve@test.fr', password: 'bonmotdepasse' });

    const logs = [
      ...vi.mocked(console.log).mock.calls,
      ...vi.mocked(console.warn).mock.calls,
      ...vi.mocked(console.error).mock.calls,
    ].join('\n');
    expect(logs).not.toContain('bonmotdepasse');
    expect(logs).not.toContain(res.body.token);
  });
});

describe('GET /api/auth/me', () => {
  it("doit renvoyer 200 et l'utilisateur connecté", async () => {
    const res = await request(app).get('/api/auth/me').set('Authorization', bearer(ADMIN));

    expect(res.status).toBe(200);
    expect(res.body).toEqual(fakeUsers[ADMIN]);
  });

  it('doit renvoyer 401 sans token', async () => {
    const res = await request(app).get('/api/auth/me');

    expect(res.status).toBe(401);
  });
});

describe('POST /api/auth/logout', () => {
  it('doit renvoyer 204 pour un utilisateur connecté', async () => {
    const res = await request(app).post('/api/auth/logout').set('Authorization', bearer(STUDENT));

    expect(res.status).toBe(204);
  });

  it('doit renvoyer 401 sans token', async () => {
    const res = await request(app).post('/api/auth/logout');

    expect(res.status).toBe(401);
  });
});
