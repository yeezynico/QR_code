import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcrypt';
import * as usersModel from '../src/models/users.model.js';
import { app } from '../src/app.js';
import { ADMIN, STUDENT, TEACHER, TEST_JWT_SECRET, bearer, fakeUsers, tokenFor } from './helpers.js';

// La base de données n'est jamais appelée : le model est simulé
vi.mock('../src/models/users.model.js', () => ({
  findAll: vi.fn(),
  findStudentsByClass: vi.fn(),
  findById: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  remove: vi.fn(),
}));

// bcrypt simulé : rapide et prévisible
vi.mock('bcrypt', () => ({
  default: { hash: vi.fn(async (password: string) => `hash(${password})`) },
}));

const model = vi.mocked(usersModel);

const validStudent = {
  last_name: 'Martin',
  first_name: 'Léa',
  email: 'Lea.Martin@Test.fr',
  password: 'motdepasse',
  role: 'student',
  class_id: 10,
};

beforeEach(() => {
  process.env.JWT_SECRET = TEST_JWT_SECRET;
  model.findById.mockImplementation(async (id: number) => fakeUsers[id] ?? null);
  // Les logs ne polluent pas la sortie des tests
  vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  vi.clearAllMocks();
  vi.restoreAllMocks();
});

describe('Connexion (toutes les routes users)', () => {
  it('doit renvoyer 401 sans token', async () => {
    const res = await request(app).get('/api/users');

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: 'Non connecté : token manquant' });
  });

  it('doit renvoyer 401 avec un token signé par un autre secret', async () => {
    const res = await request(app)
      .get('/api/users')
      .set('Authorization', `Bearer ${tokenFor(ADMIN, {}, 'mauvais-secret')}`);

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: 'Token invalide ou expiré' });
  });

  it('doit renvoyer 401 avec un token expiré', async () => {
    const res = await request(app)
      .get('/api/users')
      .set('Authorization', `Bearer ${tokenFor(ADMIN, { expiresIn: -10 })}`);

    expect(res.status).toBe(401);
  });

  it("doit renvoyer 401 si l'utilisateur du token n'existe plus", async () => {
    const res = await request(app).get('/api/users').set('Authorization', bearer(999));

    expect(res.status).toBe(401);
  });

  it('doit renvoyer 500 si JWT_SECRET est absent', async () => {
    delete process.env.JWT_SECRET;

    const res = await request(app).get('/api/users').set('Authorization', `Bearer ${tokenFor(ADMIN)}`);

    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: 'Erreur interne du serveur' });
  });
});

describe('Routes générales', () => {
  it('doit toujours répondre 200 sur /api/health sans être connecté', async () => {
    const res = await request(app).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  it('doit renvoyer 404 sur une route inconnue', async () => {
    const res = await request(app).get('/api/inconnue');

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: 'Route introuvable' });
  });

  it('doit renvoyer 400 si le JSON est mal formé', async () => {
    const res = await request(app)
      .post('/api/users')
      .set('Authorization', bearer(ADMIN))
      .set('Content-Type', 'application/json')
      .send('{ pas du json');

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: "Le corps de la requête n'est pas un JSON valide" });
  });
});

describe('GET /api/users', () => {
  it('doit renvoyer 200 et tous les utilisateurs pour un admin', async () => {
    model.findAll.mockResolvedValue(Object.values(fakeUsers));

    const res = await request(app).get('/api/users').set('Authorization', bearer(ADMIN));

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(5);
    expect(model.findAll).toHaveBeenCalled();
  });

  it('doit renvoyer 200 et uniquement les étudiants de sa classe pour un teacher', async () => {
    model.findStudentsByClass.mockResolvedValue([fakeUsers[3], fakeUsers[4]]);

    const res = await request(app).get('/api/users').set('Authorization', bearer(TEACHER));

    expect(res.status).toBe(200);
    expect(model.findStudentsByClass).toHaveBeenCalledWith(10);
    expect(model.findAll).not.toHaveBeenCalled();
  });

  it('doit renvoyer 403 pour un student', async () => {
    const res = await request(app).get('/api/users').set('Authorization', bearer(STUDENT));

    expect(res.status).toBe(403);
    expect(res.body).toEqual({ error: 'Accès refusé : rôle student non autorisé' });
  });

  it('doit renvoyer 500 si la base de données est en erreur', async () => {
    model.findAll.mockRejectedValue(new Error('connexion perdue'));

    const res = await request(app).get('/api/users').set('Authorization', bearer(ADMIN));

    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: 'Erreur interne du serveur' });
  });
});

describe('GET /api/users/:id', () => {
  it("doit renvoyer 200 et l'utilisateur pour un admin", async () => {
    const res = await request(app).get('/api/users/3').set('Authorization', bearer(ADMIN));

    expect(res.status).toBe(200);
    expect(res.body).toEqual(fakeUsers[3]);
  });

  it("doit renvoyer 404 si l'utilisateur n'existe pas", async () => {
    const res = await request(app).get('/api/users/999').set('Authorization', bearer(ADMIN));

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: 'Utilisateur introuvable' });
  });

  it("doit renvoyer 400 si l'id n'est pas un entier positif", async () => {
    const res = await request(app).get('/api/users/abc').set('Authorization', bearer(ADMIN));

    expect(res.status).toBe(400);
  });

  it('doit renvoyer 403 pour un teacher', async () => {
    const res = await request(app).get('/api/users/3').set('Authorization', bearer(TEACHER));

    expect(res.status).toBe(403);
  });
});

describe('POST /api/users', () => {
  it("doit renvoyer 201 et créer l'utilisateur avec un mot de passe hashé", async () => {
    model.create.mockImplementation(async (row) => ({ id: 6, ...row, password_hash: undefined }) as never);

    const res = await request(app).post('/api/users').set('Authorization', bearer(ADMIN)).send(validStudent);

    expect(res.status).toBe(201);
    expect(bcrypt.hash).toHaveBeenCalledWith('motdepasse', 10);
    expect(model.create).toHaveBeenCalledWith({
      last_name: 'Martin',
      first_name: 'Léa',
      email: 'lea.martin@test.fr',
      password_hash: 'hash(motdepasse)',
      role: 'student',
      class_id: 10,
    });
  });

  it('doit renvoyer 403 pour un teacher', async () => {
    const res = await request(app).post('/api/users').set('Authorization', bearer(TEACHER)).send(validStudent);

    expect(res.status).toBe(403);
    expect(model.create).not.toHaveBeenCalled();
  });

  it('doit renvoyer 403 pour un student', async () => {
    const res = await request(app).post('/api/users').set('Authorization', bearer(STUDENT)).send(validStudent);

    expect(res.status).toBe(403);
  });

  it('doit renvoyer 403 si on essaie de créer un admin', async () => {
    const res = await request(app)
      .post('/api/users')
      .set('Authorization', bearer(ADMIN))
      .send({ ...validStudent, role: 'admin', class_id: null });

    expect(res.status).toBe(403);
    expect(model.create).not.toHaveBeenCalled();
  });

  it('doit renvoyer 400 si un champ obligatoire manque', async () => {
    const { email: _email, ...withoutEmail } = validStudent;

    const res = await request(app).post('/api/users').set('Authorization', bearer(ADMIN)).send(withoutEmail);

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'Champ obligatoire manquant : email' });
  });

  it('doit renvoyer 400 si le corps est vide', async () => {
    const res = await request(app).post('/api/users').set('Authorization', bearer(ADMIN));

    expect(res.status).toBe(400);
  });

  it('doit renvoyer 400 si le mot de passe fait moins de 8 caractères', async () => {
    const res = await request(app)
      .post('/api/users')
      .set('Authorization', bearer(ADMIN))
      .send({ ...validStudent, password: '1234567' });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'Le mot de passe doit contenir au moins 8 caractères' });
  });

  it('doit accepter un mot de passe de 8 caractères pile', async () => {
    model.create.mockResolvedValue({ ...fakeUsers[4], id: 6 });

    const res = await request(app)
      .post('/api/users')
      .set('Authorization', bearer(ADMIN))
      .send({ ...validStudent, password: '12345678' });

    expect(res.status).toBe(201);
  });

  it('doit renvoyer 400 si le mot de passe dépasse 72 octets', async () => {
    const res = await request(app)
      .post('/api/users')
      .set('Authorization', bearer(ADMIN))
      .send({ ...validStudent, password: 'a'.repeat(73) });

    expect(res.status).toBe(400);
  });

  it("doit renvoyer 400 si l'email est invalide", async () => {
    const res = await request(app)
      .post('/api/users')
      .set('Authorization', bearer(ADMIN))
      .send({ ...validStudent, email: 'pas-un-email' });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'email invalide' });
  });

  it('doit renvoyer 400 si le rôle est inconnu', async () => {
    const res = await request(app)
      .post('/api/users')
      .set('Authorization', bearer(ADMIN))
      .send({ ...validStudent, role: 'directeur' });

    expect(res.status).toBe(400);
  });

  it('doit renvoyer 400 si un student est créé sans classe', async () => {
    const res = await request(app)
      .post('/api/users')
      .set('Authorization', bearer(ADMIN))
      .send({ ...validStudent, class_id: null });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'class_id est obligatoire pour un student' });
  });

  it('doit renvoyer 400 si on envoie password_hash directement', async () => {
    const res = await request(app)
      .post('/api/users')
      .set('Authorization', bearer(ADMIN))
      .send({ ...validStudent, password_hash: 'triche' });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'Champ non autorisé : password_hash' });
  });

  it("doit renvoyer 409 si l'email est déjà utilisé", async () => {
    model.create.mockRejectedValue(Object.assign(new Error('duplicate key'), { code: '23505' }));

    const res = await request(app).post('/api/users').set('Authorization', bearer(ADMIN)).send(validStudent);

    expect(res.status).toBe(409);
    expect(res.body).toEqual({ error: 'Cet email est déjà utilisé' });
  });

  it("doit renvoyer 400 si la classe n'existe pas", async () => {
    model.create.mockRejectedValue(Object.assign(new Error('foreign key'), { code: '23503' }));

    const res = await request(app).post('/api/users').set('Authorization', bearer(ADMIN)).send(validStudent);

    expect(res.status).toBe(400);
  });
});

describe('PATCH /api/users/:id', () => {
  it("doit renvoyer 200 et modifier le prénom pour un admin", async () => {
    model.update.mockResolvedValue({ ...fakeUsers[4], first_name: 'Hugues' });

    const res = await request(app)
      .patch('/api/users/4')
      .set('Authorization', bearer(ADMIN))
      .send({ first_name: 'Hugues' });

    expect(res.status).toBe(200);
    expect(res.body.first_name).toBe('Hugues');
    expect(model.update).toHaveBeenCalledWith(4, expect.objectContaining({ first_name: 'Hugues' }));
  });

  it('doit hasher le nouveau mot de passe', async () => {
    model.update.mockResolvedValue(fakeUsers[4]);

    await request(app).patch('/api/users/4').set('Authorization', bearer(ADMIN)).send({ password: 'nouveaumdp' });

    expect(model.update).toHaveBeenCalledWith(4, expect.objectContaining({ password_hash: 'hash(nouveaumdp)' }));
  });

  it('doit permettre de changer un étudiant de classe', async () => {
    model.update.mockResolvedValue({ ...fakeUsers[4], class_id: 11 });

    const res = await request(app).patch('/api/users/4').set('Authorization', bearer(ADMIN)).send({ class_id: 11 });

    expect(res.status).toBe(200);
  });

  it('doit renvoyer 403 pour un teacher', async () => {
    const res = await request(app)
      .patch('/api/users/4')
      .set('Authorization', bearer(TEACHER))
      .send({ first_name: 'Hugues' });

    expect(res.status).toBe(403);
    expect(model.update).not.toHaveBeenCalled();
  });

  it('doit renvoyer 400 si aucun champ n’est envoyé', async () => {
    const res = await request(app).patch('/api/users/4').set('Authorization', bearer(ADMIN)).send({});

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'Aucun champ à modifier' });
  });

  it("doit renvoyer 404 si l'utilisateur n'existe pas", async () => {
    const res = await request(app)
      .patch('/api/users/999')
      .set('Authorization', bearer(ADMIN))
      .send({ first_name: 'X' });

    expect(res.status).toBe(404);
  });

  it('doit renvoyer 403 si on essaie de passer un utilisateur en admin', async () => {
    const res = await request(app)
      .patch('/api/users/4')
      .set('Authorization', bearer(ADMIN))
      .send({ role: 'admin', class_id: null });

    expect(res.status).toBe(403);
  });

  it("doit renvoyer 400 si on retire la classe d'un étudiant", async () => {
    const res = await request(app).patch('/api/users/4').set('Authorization', bearer(ADMIN)).send({ class_id: null });

    expect(res.status).toBe(400);
  });

  it('doit renvoyer 400 si on donne une classe à un admin', async () => {
    const res = await request(app).patch('/api/users/5').set('Authorization', bearer(ADMIN)).send({ class_id: 10 });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: "Un admin n'a pas de classe : class_id doit être null" });
  });

  it("doit renvoyer 409 si le nouvel email est déjà utilisé", async () => {
    model.update.mockRejectedValue(Object.assign(new Error('duplicate key'), { code: '23505' }));

    const res = await request(app)
      .patch('/api/users/4')
      .set('Authorization', bearer(ADMIN))
      .send({ email: 'eleve@test.fr' });

    expect(res.status).toBe(409);
  });
});

describe('DELETE /api/users/:id', () => {
  it('doit renvoyer 204 et supprimer un étudiant pour un admin', async () => {
    model.remove.mockResolvedValue(true);

    const res = await request(app).delete('/api/users/4').set('Authorization', bearer(ADMIN));

    expect(res.status).toBe(204);
    expect(res.body).toEqual({});
    expect(model.remove).toHaveBeenCalledWith(4);
  });

  it('doit permettre à un admin de supprimer un autre admin', async () => {
    model.remove.mockResolvedValue(true);

    const res = await request(app).delete('/api/users/5').set('Authorization', bearer(ADMIN));

    expect(res.status).toBe(204);
  });

  it("doit renvoyer 404 si l'utilisateur n'existe pas", async () => {
    model.remove.mockResolvedValue(false);

    const res = await request(app).delete('/api/users/999').set('Authorization', bearer(ADMIN));

    expect(res.status).toBe(404);
  });

  it('doit renvoyer 403 pour un teacher', async () => {
    const res = await request(app).delete('/api/users/4').set('Authorization', bearer(TEACHER));

    expect(res.status).toBe(403);
    expect(model.remove).not.toHaveBeenCalled();
  });

  it('doit renvoyer 403 pour un student', async () => {
    const res = await request(app).delete('/api/users/4').set('Authorization', bearer(STUDENT));

    expect(res.status).toBe(403);
  });

  it("doit renvoyer 400 si l'id est négatif", async () => {
    const res = await request(app).delete('/api/users/-1').set('Authorization', bearer(ADMIN));

    expect(res.status).toBe(400);
  });
});
