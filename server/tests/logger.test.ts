import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import * as usersModel from '../src/models/users.model.js';
import { app } from '../src/app.js';
import { ADMIN, STUDENT, TEST_JWT_SECRET, bearer, fakeUsers } from './helpers.js';

vi.mock('../src/models/users.model.js', () => ({
  findAll: vi.fn(),
  findStudentsByClass: vi.fn(),
  findById: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  remove: vi.fn(),
}));

vi.mock('bcrypt', () => ({
  default: { hash: vi.fn(async () => 'hash') },
}));

const model = vi.mocked(usersModel);
let log: ReturnType<typeof vi.spyOn>;
let warn: ReturnType<typeof vi.spyOn>;
let error: ReturnType<typeof vi.spyOn>;

// Toutes les lignes écrites dans la console, tous niveaux confondus
function allLogs() {
  return [...log.mock.calls, ...warn.mock.calls, ...error.mock.calls].map((args) => args.join(' ')).join('\n');
}

beforeEach(() => {
  process.env.JWT_SECRET = TEST_JWT_SECRET;
  model.findById.mockImplementation(async (id: number) => fakeUsers[id] ?? null);
  log = vi.spyOn(console, 'log').mockImplementation(() => {});
  warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  error = vi.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  vi.clearAllMocks();
  vi.restoreAllMocks();
});

describe('Logs des requêtes', () => {
  it('doit écrire une ligne INFO pour une réponse 200', async () => {
    await request(app).get('/api/health');

    expect(log).toHaveBeenCalledWith(expect.stringMatching(/INFO {2}GET \/api\/health 200 \d+ms$/));
  });

  it("doit écrire une ligne INFO avec l'utilisateur pour une réponse 201", async () => {
    model.create.mockResolvedValue({ ...fakeUsers[4], id: 6 });

    await request(app).post('/api/users').set('Authorization', bearer(ADMIN)).send({
      last_name: 'Martin',
      first_name: 'Léa',
      email: 'lea@test.fr',
      password: 'motdepasse',
      role: 'student',
      class_id: 10,
    });

    expect(log).toHaveBeenCalledWith(expect.stringContaining('INFO  POST /api/users 201'));
    expect(log).toHaveBeenCalledWith(expect.stringContaining('user=1(admin)'));
  });

  it('doit écrire une ligne WARN avec le motif pour une réponse 400', async () => {
    await request(app).post('/api/users').set('Authorization', bearer(ADMIN)).send({});

    expect(warn).toHaveBeenCalledWith(
      expect.stringMatching(/WARN {2}POST \/api\/users 400 \d+ms user=1\(admin\) - Champ obligatoire manquant/),
    );
  });

  it('doit écrire une ligne WARN pour une réponse 401', async () => {
    await request(app).get('/api/users');

    expect(warn).toHaveBeenCalledWith(expect.stringContaining('GET /api/users 401'));
  });

  it("doit écrire une ligne WARN avec l'utilisateur et le motif pour une réponse 403", async () => {
    await request(app).get('/api/users').set('Authorization', bearer(STUDENT));

    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('GET /api/users 403'),
    );
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('user=3(student) - Accès refusé : rôle student non autorisé'),
    );
  });

  it('doit écrire une ligne WARN pour une réponse 404', async () => {
    await request(app).get('/api/users/999').set('Authorization', bearer(ADMIN));

    expect(warn).toHaveBeenCalledWith(expect.stringContaining('GET /api/users/999 404'));
  });

  it('doit écrire une ligne ERROR pour une réponse 500', async () => {
    model.findAll.mockRejectedValue(new Error('connexion perdue'));

    await request(app).get('/api/users').set('Authorization', bearer(ADMIN));

    expect(error).toHaveBeenCalledWith(expect.stringContaining('ERROR GET /api/users 500'));
  });

  it("ne doit jamais écrire le mot de passe dans les logs", async () => {
    model.create.mockResolvedValue({ ...fakeUsers[4], id: 6 });

    await request(app).post('/api/users').set('Authorization', bearer(ADMIN)).send({
      last_name: 'Martin',
      first_name: 'Léa',
      email: 'lea@test.fr',
      password: 'MotDePasseSecret',
      role: 'student',
      class_id: 10,
    });

    expect(allLogs()).not.toContain('MotDePasseSecret');
  });
});
