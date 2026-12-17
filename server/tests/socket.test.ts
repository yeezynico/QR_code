import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createServer, type Server as HttpServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import request from 'supertest';
import { io as connect, type Socket } from 'socket.io-client';
import * as usersModel from '../src/models/users.model.js';
import * as sessionsModel from '../src/models/sessions.model.js';
import * as qrCodesModel from '../src/models/qr-codes.model.js';
import * as attendancesModel from '../src/models/attendances.model.js';
import { app } from '../src/app.js';
import { closeSocketServer, createSocketServer } from '../src/socket.js';
import { ADMIN, STUDENT, TEACHER, TEST_JWT_SECRET, bearer, fakeUsers, tokenFor } from './helpers.js';

// La base de données n'est jamais appelée : les models sont simulés.
// Un vrai serveur (API + Socket.io) est lancé sur un port libre, et les tests s'y connectent
// avec socket.io-client, comme le fera le front.
vi.mock('../src/models/users.model.js', () => ({ findById: vi.fn() }));
vi.mock('../src/models/sessions.model.js', () => ({ findById: vi.fn() }));
vi.mock('../src/models/qr-codes.model.js', () => ({ findValidByToken: vi.fn() }));
vi.mock('../src/models/attendances.model.js', () => ({ sign: vi.fn() }));

const users = vi.mocked(usersModel);
const sessions = vi.mocked(sessionsModel);
const qrCodes = vi.mocked(qrCodesModel);
const attendances = vi.mocked(attendancesModel);

const start = new Date('2026-12-16T09:00:00Z');
const end = new Date('2026-12-16T12:00:00Z');
// Session 45 : celle du teacher 2 (classe 10) ; session 46 : celle d'un autre intervenant
const fakeSessions = {
  45: { id: 45, subject: 'React', teacher_id: TEACHER, class_id: 10, start_at: start, end_at: end },
  46: { id: 46, subject: 'SQL', teacher_id: 99, class_id: 11, start_at: start, end_at: end },
};

const validQr = { id: 1, session_id: 45, token: 'bon-token', created_at: start, expires_at: end, class_id: 10 };
const signed = { id: 900, session_id: 45, student_id: STUDENT, status: 'present' as const, signed_at: new Date() };

let server: HttpServer;
let url: string;
const sockets: Socket[] = [];

beforeAll(async () => {
  server = createServer(app);
  createSocketServer(server);
  await new Promise<void>((resolve) => server.listen(0, resolve));
  url = `http://localhost:${(server.address() as AddressInfo).port}`;
});

afterAll(async () => {
  await closeSocketServer();
  await new Promise((resolve) => server.close(resolve));
});

beforeEach(() => {
  process.env.JWT_SECRET = TEST_JWT_SECRET;
  users.findById.mockImplementation(async (id: number) => fakeUsers[id] ?? null);
  sessions.findById.mockImplementation(async (id: number) => fakeSessions[id as 45 | 46] ?? null);
  qrCodes.findValidByToken.mockImplementation(async (token: string) => (token === 'bon-token' ? validQr : null));
  attendances.sign.mockResolvedValue(signed);
  vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  for (const socket of sockets.splice(0)) socket.disconnect();
  vi.clearAllMocks();
  vi.restoreAllMocks();
});

// ---------- Outils ----------

// Se connecte avec un token (ou sans) ; renvoie la socket connectée, ou l'erreur de connexion
function open(token?: string): Promise<{ socket: Socket; error?: string }> {
  return new Promise((resolve) => {
    const socket = connect(url, { auth: token === undefined ? {} : { token }, transports: ['websocket'], reconnection: false });
    sockets.push(socket);
    socket.on('connect', () => resolve({ socket }));
    socket.on('connect_error', (err) => resolve({ socket, error: err.message }));
  });
}

async function connectAs(userId: number) {
  const { socket, error } = await open(tokenFor(userId));
  if (error) throw new Error(`connexion refusée : ${error}`);
  return socket;
}

function join(socket: Socket, sessionId: unknown): Promise<{ ok?: true; error?: string }> {
  return socket.emitWithAck('session:join', sessionId);
}

// Attend un événement ; renvoie null s'il n'arrive pas dans le délai
function waitFor(socket: Socket, event: string, ms = 300): Promise<any> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(null), ms);
    socket.once(event, (data) => {
      clearTimeout(timer);
      resolve(data);
    });
  });
}

function studentSigns() {
  return request(server).post('/api/attendances').set('Authorization', bearer(STUDENT)).send({ token: 'bon-token' });
}

// ---------- Tests ----------

describe('Connexion Socket.io', () => {
  it('doit accepter un utilisateur connecté (token valide)', async () => {
    const { error } = await open(tokenFor(TEACHER));

    expect(error).toBeUndefined();
  });

  it('doit refuser une connexion sans token', async () => {
    const { error } = await open();

    expect(error).toBe('Non connecté : token manquant');
  });

  it('doit refuser un token signé par un autre secret', async () => {
    const { error } = await open(tokenFor(TEACHER, {}, 'mauvais-secret'));

    expect(error).toBe('Token invalide ou expiré');
  });

  it('doit refuser un token expiré', async () => {
    const { error } = await open(tokenFor(TEACHER, { expiresIn: -10 }));

    expect(error).toBe('Token invalide ou expiré');
  });

  it("doit refuser un token dont l'utilisateur n'existe plus", async () => {
    const { error } = await open(tokenFor(999));

    expect(error).toBe("Non connecté : l'utilisateur du token n'existe plus");
  });

  it('doit renvoyer un message générique si JWT_SECRET est absent', async () => {
    delete process.env.JWT_SECRET;

    const { error } = await open(tokenFor(TEACHER, {}, TEST_JWT_SECRET));

    expect(error).toBe('Erreur interne du serveur');
  });
});

describe('session:join (suivre une session en direct)', () => {
  it('doit accepter le teacher pour sa session', async () => {
    const prof = await connectAs(TEACHER);

    expect(await join(prof, 45)).toEqual({ ok: true });
  });

  it("doit refuser le teacher pour la session d'un autre intervenant", async () => {
    const prof = await connectAs(TEACHER);

    expect(await join(prof, 46)).toEqual({ error: "Accès refusé : cette session n'est pas la vôtre" });
  });

  it("doit accepter l'admin pour n'importe quelle session", async () => {
    const admin = await connectAs(ADMIN);

    expect(await join(admin, 46)).toEqual({ ok: true });
  });

  it('doit refuser un student (il ne voit pas les signatures des autres)', async () => {
    const eleve = await connectAs(STUDENT);

    expect(await join(eleve, 45)).toEqual({ error: 'Accès refusé : rôle student non autorisé' });
    expect(sessions.findById).not.toHaveBeenCalled();
  });

  it("doit répondre une erreur si la session n'existe pas", async () => {
    const admin = await connectAs(ADMIN);

    expect(await join(admin, 999)).toEqual({ error: 'Session introuvable' });
  });

  it.each([['abc'], [-1], [1.5], [99999999999], [null]])("doit refuser l'id invalide %s", async (id) => {
    const admin = await connectAs(ADMIN);

    expect(await join(admin, id)).toEqual({ error: "L'id de la session doit être un entier positif" });
  });

  it("doit accepter l'id envoyé en texte (\"45\")", async () => {
    const prof = await connectAs(TEACHER);

    expect(await join(prof, '45')).toEqual({ ok: true });
  });

  it('doit répondre « Erreur interne du serveur » si la base est en erreur', async () => {
    sessions.findById.mockRejectedValue(new Error('connexion perdue'));
    const admin = await connectAs(ADMIN);

    expect(await join(admin, 45)).toEqual({ error: 'Erreur interne du serveur' });
  });
});

describe('attendance:signed (signature en direct)', () => {
  it('doit envoyer la signature au teacher qui suit la session, avec le nom de l’étudiant', async () => {
    const prof = await connectAs(TEACHER);
    await join(prof, 45);
    const received = waitFor(prof, 'attendance:signed');

    const res = await studentSigns();

    expect(res.status).toBe(201);
    expect(await received).toEqual({
      id: 900,
      session_id: 45,
      student_id: STUDENT,
      status: 'present',
      signed_at: signed.signed_at.toISOString(),
      last_name: 'Eleve',
      first_name: 'Emma',
    });
  });

  it("doit envoyer la signature à l'admin qui suit la session", async () => {
    const admin = await connectAs(ADMIN);
    await join(admin, 45);
    const received = waitFor(admin, 'attendance:signed');

    await studentSigns();

    expect(await received).not.toBeNull();
  });

  it('ne doit rien envoyer à qui suit une autre session', async () => {
    const admin = await connectAs(ADMIN);
    await join(admin, 46);
    const received = waitFor(admin, 'attendance:signed');

    await studentSigns();

    expect(await received).toBeNull();
  });

  it('ne doit rien envoyer à qui est connecté sans suivre la session', async () => {
    const prof = await connectAs(TEACHER);
    const received = waitFor(prof, 'attendance:signed');

    await studentSigns();

    expect(await received).toBeNull();
  });

  it("ne doit rien envoyer à un student, même s'il a essayé de suivre la session", async () => {
    const autreEleve = await connectAs(4);
    await join(autreEleve, 45);
    const received = waitFor(autreEleve, 'attendance:signed');

    await studentSigns();

    expect(await received).toBeNull();
  });

  it('ne doit rien envoyer si la signature est refusée (déjà signé → 409)', async () => {
    attendances.sign.mockResolvedValue(null);
    const prof = await connectAs(TEACHER);
    await join(prof, 45);
    const received = waitFor(prof, 'attendance:signed');

    const res = await studentSigns();

    expect(res.status).toBe(409);
    expect(await received).toBeNull();
  });

  it('ne doit plus rien envoyer après session:leave', async () => {
    const prof = await connectAs(TEACHER);
    await join(prof, 45);
    expect(await prof.emitWithAck('session:leave', 45)).toEqual({ ok: true });
    const received = waitFor(prof, 'attendance:signed');

    await studentSigns();

    expect(await received).toBeNull();
  });

  it('doit envoyer à tous ceux qui suivent la session (plusieurs onglets)', async () => {
    const onglet1 = await connectAs(TEACHER);
    const onglet2 = await connectAs(TEACHER);
    await join(onglet1, 45);
    await join(onglet2, 45);
    const received = Promise.all([waitFor(onglet1, 'attendance:signed'), waitFor(onglet2, 'attendance:signed')]);

    await studentSigns();

    const [a, b] = await received;
    expect(a).not.toBeNull();
    expect(b).not.toBeNull();
  });
});

describe('CORS de Socket.io', () => {
  it('doit autoriser le front local', async () => {
    const res = await request(server).get('/socket.io/?EIO=4&transport=polling').set('Origin', 'http://localhost:5173');

    expect(res.status).toBe(200);
    expect(res.headers['access-control-allow-origin']).toBe('http://localhost:5173');
  });

  it('ne doit pas autoriser une autre origine', async () => {
    const res = await request(server).get('/socket.io/?EIO=4&transport=polling').set('Origin', 'http://site-pirate.fr');

    expect(res.headers['access-control-allow-origin']).toBeUndefined();
  });
});

describe('Logs Socket.io', () => {
  it('doit loguer la connexion et le session:join avec qui', async () => {
    const prof = await connectAs(TEACHER);
    await join(prof, 45);

    expect(console.log).toHaveBeenCalledWith(expect.stringContaining('INFO  SOCKET connexion user=2(teacher)'));
    expect(console.log).toHaveBeenCalledWith(expect.stringContaining('INFO  SOCKET session:join 45 user=2(teacher)'));
  });

  it('doit loguer un refus en WARN', async () => {
    const eleve = await connectAs(STUDENT);
    await join(eleve, 45);

    expect(console.warn).toHaveBeenCalledWith(
      expect.stringContaining('WARN  SOCKET session:join 45 - Accès refusé : rôle student non autorisé user=3(student)'),
    );
  });

  it('ne doit jamais écrire le token dans les logs', async () => {
    const token = tokenFor(TEACHER);
    await open(token);
    await open(tokenFor(TEACHER, {}, 'mauvais-secret'));

    const logs = [
      ...vi.mocked(console.log).mock.calls,
      ...vi.mocked(console.warn).mock.calls,
      ...vi.mocked(console.error).mock.calls,
    ].join('\n');
    expect(logs).not.toContain(token);
  });
});
