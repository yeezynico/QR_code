import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import { createHash } from 'node:crypto';
import * as usersModel from '../src/models/users.model.js';
import * as passwordResetsModel from '../src/models/password-resets.model.js';
import * as mail from '../src/mail.js';
import { app } from '../src/app.js';
import { TEST_JWT_SECRET, fakeUsers } from './helpers.js';

// La base de données et Mailtrap ne sont jamais appelés : tout est simulé
vi.mock('../src/models/users.model.js', () => ({
  findById: vi.fn(),
  findByEmail: vi.fn(),
  updatePassword: vi.fn(),
}));
vi.mock('../src/models/password-resets.model.js', () => ({
  create: vi.fn(),
  use: vi.fn(),
  invalidateAllForUser: vi.fn(),
}));
vi.mock('../src/mail.js', () => ({ sendMail: vi.fn() }));
vi.mock('bcrypt', () => ({ default: { hash: vi.fn(async (password: string) => `hash(${password})`) } }));

const users = vi.mocked(usersModel);
const resets = vi.mocked(passwordResetsModel);
const sendMail = vi.mocked(mail.sendMail);

const emma = fakeUsers[3]; // eleve@test.fr

const sha256 = (text: string) => createHash('sha256').update(text).digest('hex');

// Le jeton contenu dans le lien de l'email envoyé
function tokenFromMail() {
  const text = sendMail.mock.calls[0][0].text;
  const link = text.match(/https?:\/\/\S+/)![0];
  return decodeURIComponent(new URL(link).searchParams.get('token')!);
}

function allLogs() {
  return [
    ...vi.mocked(console.log).mock.calls,
    ...vi.mocked(console.warn).mock.calls,
    ...vi.mocked(console.error).mock.calls,
  ].join('\n');
}

beforeEach(() => {
  process.env.JWT_SECRET = TEST_JWT_SECRET;
  users.findByEmail.mockImplementation(async (email: string) => (email === emma.email ? emma : null));
  users.updatePassword.mockResolvedValue(true);
  resets.use.mockResolvedValue(null);
  vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  delete process.env.FRONT_URL;
  vi.clearAllMocks();
  vi.restoreAllMocks();
});

const SAME_MESSAGE = { message: 'Si un compte existe avec cet email, un lien de réinitialisation vient d’être envoyé.' };

describe('POST /api/auth/forgot-password', () => {
  it('doit envoyer un email avec un lien valable 30 minutes si le compte existe', async () => {
    const res = await request(app).post('/api/auth/forgot-password').send({ email: 'eleve@test.fr' });

    expect(res.status).toBe(200);
    expect(res.body).toEqual(SAME_MESSAGE);
    expect(sendMail).toHaveBeenCalledTimes(1);
    expect(sendMail.mock.calls[0][0].to).toBe('eleve@test.fr');
    expect(sendMail.mock.calls[0][0].text).toContain('http://localhost:5173/reset-password?token=');
    expect(resets.create).toHaveBeenCalledWith(3, expect.any(String), 30 * 60);
  });

  it('doit stocker seulement le hash du jeton, jamais le jeton envoyé', async () => {
    await request(app).post('/api/auth/forgot-password').send({ email: 'eleve@test.fr' });

    const token = tokenFromMail();
    const stored = resets.create.mock.calls[0][1];
    expect(stored).not.toBe(token);
    expect(stored).toBe(sha256(token));
  });

  it('doit créer un jeton différent à chaque demande', async () => {
    await request(app).post('/api/auth/forgot-password').send({ email: 'eleve@test.fr' });
    await request(app).post('/api/auth/forgot-password').send({ email: 'eleve@test.fr' });

    expect(resets.create.mock.calls[0][1]).not.toBe(resets.create.mock.calls[1][1]);
  });

  it('doit répondre exactement pareil si le compte n’existe pas, sans envoyer d’email', async () => {
    const res = await request(app).post('/api/auth/forgot-password').send({ email: 'inconnu@test.fr' });

    expect(res.status).toBe(200);
    expect(res.body).toEqual(SAME_MESSAGE);
    expect(sendMail).not.toHaveBeenCalled();
    expect(resets.create).not.toHaveBeenCalled();
  });

  it("doit accepter l'email avec des majuscules et des espaces", async () => {
    await request(app).post('/api/auth/forgot-password').send({ email: '  Eleve@Test.FR ' });

    expect(users.findByEmail).toHaveBeenCalledWith('eleve@test.fr');
    expect(sendMail).toHaveBeenCalled();
  });

  it("doit répondre 200 quand même si l'email ne part pas (sinon on saurait que le compte existe)", async () => {
    sendMail.mockRejectedValue(new Error('MAILTRAP_API_KEY manquant dans le .env'));

    const res = await request(app).post('/api/auth/forgot-password').send({ email: 'eleve@test.fr' });

    expect(res.status).toBe(200);
    expect(res.body).toEqual(SAME_MESSAGE);
    expect(console.error).toHaveBeenCalledWith(
      expect.stringContaining('ERROR MAIL mot de passe oublié non envoyé user=3(student)'),
      'MAILTRAP_API_KEY manquant dans le .env',
    );
  });

  it("doit utiliser FRONT_URL pour l'adresse du lien", async () => {
    process.env.FRONT_URL = 'https://qr-code.vercel.app';

    await request(app).post('/api/auth/forgot-password').send({ email: 'eleve@test.fr' });

    expect(sendMail.mock.calls[0][0].text).toContain('https://qr-code.vercel.app/reset-password?token=');
  });

  it("doit échapper le prénom dans le HTML de l'email", async () => {
    users.findByEmail.mockResolvedValue({ ...emma, first_name: '<script>alert(1)</script>' });

    await request(app).post('/api/auth/forgot-password').send({ email: 'eleve@test.fr' });

    const html = sendMail.mock.calls[0][0].html;
    expect(html).not.toContain('<script>');
    expect(html).toContain('&lt;script&gt;');
  });

  it("doit renvoyer 400 si l'email manque", async () => {
    const res = await request(app).post('/api/auth/forgot-password').send({});

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'Email obligatoire' });
  });

  it("doit renvoyer 400 si l'email n'est pas un texte", async () => {
    const res = await request(app).post('/api/auth/forgot-password').send({ email: 42 });

    expect(res.status).toBe(400);
  });

  it('doit renvoyer 400 pour un champ inconnu', async () => {
    const res = await request(app).post('/api/auth/forgot-password').send({ email: 'eleve@test.fr', role: 'admin' });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'Champ non autorisé : role' });
  });

  it('ne doit jamais écrire le jeton dans les logs ni le renvoyer dans la réponse', async () => {
    const res = await request(app).post('/api/auth/forgot-password').send({ email: 'eleve@test.fr' });

    const token = tokenFromMail();
    expect(JSON.stringify(res.body)).not.toContain(token);
    expect(allLogs()).not.toContain(token);
  });
});

describe('POST /api/auth/reset-password', () => {
  const token = 'jeton-recu-par-email';

  it('doit changer le mot de passe avec un jeton valable', async () => {
    resets.use.mockResolvedValue(3);

    const res = await request(app).post('/api/auth/reset-password').send({ token, password: 'nouveaumdp' });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ message: 'Mot de passe modifié : vous pouvez vous connecter.' });
    expect(resets.use).toHaveBeenCalledWith(sha256(token));
    expect(users.updatePassword).toHaveBeenCalledWith(3, 'hash(nouveaumdp)');
  });

  it("doit invalider les autres liens de l'utilisateur après le changement", async () => {
    resets.use.mockResolvedValue(3);

    await request(app).post('/api/auth/reset-password').send({ token, password: 'nouveaumdp' });

    expect(resets.invalidateAllForUser).toHaveBeenCalledWith(3);
  });

  it('doit renvoyer 400 si le jeton est inconnu, expiré ou déjà utilisé', async () => {
    resets.use.mockResolvedValue(null);

    const res = await request(app).post('/api/auth/reset-password').send({ token, password: 'nouveaumdp' });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'Lien de réinitialisation invalide ou expiré' });
    expect(users.updatePassword).not.toHaveBeenCalled();
  });

  it('doit refuser un mot de passe trop court SANS utiliser le jeton (le lien reste valable)', async () => {
    const res = await request(app).post('/api/auth/reset-password').send({ token, password: '1234567' });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'Le mot de passe doit contenir au moins 8 caractères' });
    expect(resets.use).not.toHaveBeenCalled();
  });

  it('doit refuser un mot de passe de plus de 72 octets', async () => {
    const res = await request(app).post('/api/auth/reset-password').send({ token, password: 'a'.repeat(73) });

    expect(res.status).toBe(400);
    expect(resets.use).not.toHaveBeenCalled();
  });

  it('doit accepter un mot de passe de 8 caractères pile', async () => {
    resets.use.mockResolvedValue(3);

    const res = await request(app).post('/api/auth/reset-password').send({ token, password: '12345678' });

    expect(res.status).toBe(200);
  });

  it('doit renvoyer 400 si le jeton manque', async () => {
    const res = await request(app).post('/api/auth/reset-password').send({ password: 'nouveaumdp' });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'Le jeton de réinitialisation est obligatoire' });
  });

  it('doit renvoyer 400 si le mot de passe manque', async () => {
    const res = await request(app).post('/api/auth/reset-password').send({ token });

    expect(res.status).toBe(400);
  });

  it('doit renvoyer 400 pour un champ inconnu (ex. user_id)', async () => {
    const res = await request(app).post('/api/auth/reset-password').send({ token, password: 'nouveaumdp', user_id: 1 });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'Champ non autorisé : user_id' });
  });

  it('doit renvoyer 500 si la base est en erreur', async () => {
    resets.use.mockRejectedValue(new Error('connexion perdue'));

    const res = await request(app).post('/api/auth/reset-password').send({ token, password: 'nouveaumdp' });

    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: 'Erreur interne du serveur' });
  });

  it('ne doit jamais écrire le mot de passe ni le jeton dans les logs', async () => {
    resets.use.mockResolvedValue(3);

    await request(app).post('/api/auth/reset-password').send({ token, password: 'nouveaumdp' });

    expect(allLogs()).not.toContain('nouveaumdp');
    expect(allLogs()).not.toContain(token);
  });
});
