import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import * as usersModel from '../src/models/users.model.js';
import * as sessionsModel from '../src/models/sessions.model.js';
import * as qrCodesModel from '../src/models/qr-codes.model.js';
import * as attendancesModel from '../src/models/attendances.model.js';
import { app } from '../src/app.js';
import { ADMIN, STUDENT, TEACHER, TEST_JWT_SECRET, bearer, fakeUsers } from './helpers.js';

// La base de données n'est jamais appelée : les models sont simulés
vi.mock('../src/models/users.model.js', () => ({ findById: vi.fn() }));
vi.mock('../src/models/sessions.model.js', () => ({ findById: vi.fn() }));
vi.mock('../src/models/qr-codes.model.js', () => ({ findValidByToken: vi.fn() }));
vi.mock('../src/models/attendances.model.js', () => ({
  sign: vi.fn(),
  findBySession: vi.fn(),
  findByStudent: vi.fn(),
}));

const users = vi.mocked(usersModel);
const sessions = vi.mocked(sessionsModel);
const qrCodes = vi.mocked(qrCodesModel);
const attendances = vi.mocked(attendancesModel);

const start = new Date('2026-12-16T09:00:00Z');
const end = new Date('2026-12-16T12:00:00Z');
const fakeSessions = {
  45: { id: 45, subject: 'React', teacher_id: TEACHER, class_id: 10, start_at: start, end_at: end },
  46: { id: 46, subject: 'SQL', teacher_id: 99, class_id: 11, start_at: start, end_at: end },
};

// QR code valide de la session 45 (classe 10, celle de l'étudiant 3)
const validQr = {
  id: 1,
  session_id: 45,
  token: 'bon-token',
  created_at: start,
  expires_at: new Date('2026-12-16T09:05:00Z'),
  class_id: 10,
};

const signed = { id: 900, session_id: 45, student_id: STUDENT, status: 'present' as const, signed_at: new Date() };

beforeEach(() => {
  process.env.JWT_SECRET = TEST_JWT_SECRET;
  users.findById.mockImplementation(async (id: number) => fakeUsers[id] ?? null);
  sessions.findById.mockImplementation(async (id: number) => fakeSessions[id as 45 | 46] ?? null);
  qrCodes.findValidByToken.mockImplementation(async (token: string) => (token === 'bon-token' ? validQr : null));
  vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  vi.clearAllMocks();
  vi.restoreAllMocks();
});

describe('POST /api/attendances', () => {
  it('doit renvoyer 201 et passer la présence à « present »', async () => {
    attendances.sign.mockResolvedValue(signed);

    const res = await request(app).post('/api/attendances').set('Authorization', bearer(STUDENT)).send({ token: 'bon-token' });

    expect(res.status).toBe(201);
    expect(res.body.status).toBe('present');
    expect(attendances.sign).toHaveBeenCalledWith(45, STUDENT);
  });

  it('doit renvoyer 409 si l’étudiant a déjà signé', async () => {
    attendances.sign.mockResolvedValue(null);

    const res = await request(app).post('/api/attendances').set('Authorization', bearer(STUDENT)).send({ token: 'bon-token' });

    expect(res.status).toBe(409);
    expect(res.body).toEqual({ error: 'Vous avez déjà signé pour cette session' });
  });

  it('doit renvoyer 404 si le QR code est inconnu ou expiré', async () => {
    const res = await request(app).post('/api/attendances').set('Authorization', bearer(STUDENT)).send({ token: 'expire' });

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: 'QR code inconnu ou expiré' });
    expect(attendances.sign).not.toHaveBeenCalled();
  });

  it('doit renvoyer 403 si la session est celle d’une autre classe', async () => {
    qrCodes.findValidByToken.mockResolvedValue({ ...validQr, session_id: 46, class_id: 11 });

    const res = await request(app).post('/api/attendances').set('Authorization', bearer(STUDENT)).send({ token: 'bon-token' });

    expect(res.status).toBe(403);
    expect(attendances.sign).not.toHaveBeenCalled();
  });

  it('doit renvoyer 400 sans token', async () => {
    const res = await request(app).post('/api/attendances').set('Authorization', bearer(STUDENT)).send({});

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'Le token du QR code est obligatoire' });
  });

  it("doit renvoyer 400 si le token n'est pas un texte", async () => {
    const res = await request(app).post('/api/attendances').set('Authorization', bearer(STUDENT)).send({ token: 42 });

    expect(res.status).toBe(400);
  });

  it('doit renvoyer 403 pour un teacher', async () => {
    const res = await request(app).post('/api/attendances').set('Authorization', bearer(TEACHER)).send({ token: 'bon-token' });

    expect(res.status).toBe(403);
    expect(attendances.sign).not.toHaveBeenCalled();
  });

  it('doit renvoyer 403 pour un admin', async () => {
    const res = await request(app).post('/api/attendances').set('Authorization', bearer(ADMIN)).send({ token: 'bon-token' });

    expect(res.status).toBe(403);
  });

  it('doit renvoyer 401 sans être connecté', async () => {
    const res = await request(app).post('/api/attendances').send({ token: 'bon-token' });

    expect(res.status).toBe(401);
  });
});

describe('GET /api/sessions/:id/attendances (feuille d’émargement)', () => {
  const sheet = [
    { ...signed, last_name: 'Eleve', first_name: 'Emma' },
    { id: 901, session_id: 45, student_id: 4, status: 'absent' as const, signed_at: null, last_name: 'Eleve', first_name: 'Hugo' },
  ];

  it('doit renvoyer la feuille de sa session pour un teacher', async () => {
    attendances.findBySession.mockResolvedValue(sheet);

    const res = await request(app).get('/api/sessions/45/attendances').set('Authorization', bearer(TEACHER));

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(2);
    expect(attendances.findBySession).toHaveBeenCalledWith(45);
  });

  it("doit renvoyer la feuille de n'importe quelle session pour un admin", async () => {
    attendances.findBySession.mockResolvedValue([]);

    const res = await request(app).get('/api/sessions/46/attendances').set('Authorization', bearer(ADMIN));

    expect(res.status).toBe(200);
  });

  it("doit renvoyer 403 pour un teacher si ce n'est pas sa session", async () => {
    const res = await request(app).get('/api/sessions/46/attendances').set('Authorization', bearer(TEACHER));

    expect(res.status).toBe(403);
    expect(attendances.findBySession).not.toHaveBeenCalled();
  });

  it('doit renvoyer 403 pour un student (il ne voit pas les autres étudiants)', async () => {
    const res = await request(app).get('/api/sessions/45/attendances').set('Authorization', bearer(STUDENT));

    expect(res.status).toBe(403);
    expect(attendances.findBySession).not.toHaveBeenCalled();
  });

  it("doit renvoyer 404 si la session n'existe pas", async () => {
    const res = await request(app).get('/api/sessions/999/attendances').set('Authorization', bearer(ADMIN));

    expect(res.status).toBe(404);
  });
});

describe('GET /api/users/me/attendances (historique)', () => {
  it('doit renvoyer uniquement les présences de l’étudiant connecté', async () => {
    attendances.findByStudent.mockResolvedValue([{ ...signed, subject: 'React', start_at: start, end_at: end }]);

    const res = await request(app).get('/api/users/me/attendances').set('Authorization', bearer(STUDENT));

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(attendances.findByStudent).toHaveBeenCalledWith(STUDENT);
  });

  it('doit renvoyer 403 pour un teacher', async () => {
    const res = await request(app).get('/api/users/me/attendances').set('Authorization', bearer(TEACHER));

    expect(res.status).toBe(403);
  });

  it('doit renvoyer 403 pour un admin', async () => {
    const res = await request(app).get('/api/users/me/attendances').set('Authorization', bearer(ADMIN));

    expect(res.status).toBe(403);
  });

  it('doit renvoyer 401 sans être connecté', async () => {
    const res = await request(app).get('/api/users/me/attendances');

    expect(res.status).toBe(401);
  });
});
