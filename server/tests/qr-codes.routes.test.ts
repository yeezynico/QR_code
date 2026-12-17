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
vi.mock('../src/models/qr-codes.model.js', () => ({ findValidBySession: vi.fn(), create: vi.fn() }));
vi.mock('../src/models/attendances.model.js', () => ({ createNotSignedForClass: vi.fn() }));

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

const existingQr = {
  id: 1,
  session_id: 45,
  token: 'token-deja-valide',
  created_at: new Date('2026-12-16T09:00:00Z'),
  expires_at: new Date('2026-12-16T09:05:00Z'),
};

beforeEach(() => {
  process.env.JWT_SECRET = TEST_JWT_SECRET;
  users.findById.mockImplementation(async (id: number) => fakeUsers[id] ?? null);
  sessions.findById.mockImplementation(async (id: number) => fakeSessions[id as 45 | 46] ?? null);
  qrCodes.create.mockImplementation(async (sessionId, token) => ({ ...existingQr, id: 2, session_id: sessionId, token }));
  vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  vi.clearAllMocks();
  vi.restoreAllMocks();
});

describe('GET /api/sessions/:id/qr-code', () => {
  it('doit créer un QR code valable 5 minutes si aucun n’est valide', async () => {
    qrCodes.findValidBySession.mockResolvedValue(null);

    const res = await request(app).get('/api/sessions/45/qr-code').set('Authorization', bearer(TEACHER));

    expect(res.status).toBe(200);
    expect(qrCodes.create).toHaveBeenCalledWith(45, expect.any(String), 300);
    expect(res.body.session_id).toBe(45);
    expect(res.body.token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(res.body).toHaveProperty('expires_at');
  });

  it('doit créer un token différent à chaque nouveau QR code', async () => {
    qrCodes.findValidBySession.mockResolvedValue(null);

    const a = await request(app).get('/api/sessions/45/qr-code').set('Authorization', bearer(TEACHER));
    const b = await request(app).get('/api/sessions/45/qr-code').set('Authorization', bearer(TEACHER));

    expect(a.body.token).not.toBe(b.body.token);
  });

  it('doit renvoyer le QR code encore valide au lieu d’en créer un', async () => {
    qrCodes.findValidBySession.mockResolvedValue(existingQr);

    const res = await request(app).get('/api/sessions/45/qr-code').set('Authorization', bearer(TEACHER));

    expect(res.status).toBe(200);
    expect(res.body.token).toBe('token-deja-valide');
    expect(qrCodes.create).not.toHaveBeenCalled();
  });

  it('doit mettre chaque étudiant de la classe en « pas signé »', async () => {
    qrCodes.findValidBySession.mockResolvedValue(existingQr);

    await request(app).get('/api/sessions/45/qr-code').set('Authorization', bearer(TEACHER));

    expect(attendances.createNotSignedForClass).toHaveBeenCalledWith(45, 10);
  });

  it("doit renvoyer 403 pour un teacher si ce n'est pas sa session", async () => {
    const res = await request(app).get('/api/sessions/46/qr-code').set('Authorization', bearer(TEACHER));

    expect(res.status).toBe(403);
    expect(qrCodes.create).not.toHaveBeenCalled();
    expect(attendances.createNotSignedForClass).not.toHaveBeenCalled();
  });

  it('doit renvoyer 403 pour un admin', async () => {
    const res = await request(app).get('/api/sessions/45/qr-code').set('Authorization', bearer(ADMIN));

    expect(res.status).toBe(403);
  });

  it('doit renvoyer 403 pour un student', async () => {
    const res = await request(app).get('/api/sessions/45/qr-code').set('Authorization', bearer(STUDENT));

    expect(res.status).toBe(403);
  });

  it("doit renvoyer 404 si la session n'existe pas", async () => {
    const res = await request(app).get('/api/sessions/999/qr-code').set('Authorization', bearer(TEACHER));

    expect(res.status).toBe(404);
  });

  it('doit renvoyer 401 sans token', async () => {
    const res = await request(app).get('/api/sessions/45/qr-code');

    expect(res.status).toBe(401);
  });
});
