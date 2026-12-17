import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MailtrapClient } from 'mailtrap';
import { sendMail } from '../src/mail.js';

// Mailtrap n'est jamais appelé : le client est simulé, on vérifie ce qu'on lui donne
const send = vi.fn();
vi.mock('mailtrap', () => ({ MailtrapClient: vi.fn(function () { return { send }; }) }));

const Client = vi.mocked(MailtrapClient);
const mail = { to: 'eleve@test.fr', subject: 'Sujet', text: 'texte', html: '<p>html</p>' };

beforeEach(() => {
  process.env.MAILTRAP_API_KEY = 'fausse-cle-de-test';
  process.env.MAILTRAP_USE_SANDBOX = 'true';
  process.env.MAILTRAP_SANDBOX_ID = '123';
});

afterEach(() => {
  for (const name of ['MAILTRAP_API_KEY', 'MAILTRAP_USE_SANDBOX', 'MAILTRAP_SANDBOX_ID', 'MAIL_FROM']) delete process.env[name];
  vi.clearAllMocks();
});

describe('sendMail', () => {
  it('doit envoyer dans la boîte de test Mailtrap (sandbox) en local', async () => {
    await sendMail(mail);

    expect(Client).toHaveBeenCalledWith({ token: 'fausse-cle-de-test', sandbox: true, sandboxId: 123 });
    expect(send).toHaveBeenCalledWith({
      from: { email: 'no-reply@qr-code.test', name: 'QR code - Émargement' },
      to: [{ email: 'eleve@test.fr' }],
      subject: 'Sujet',
      text: 'texte',
      html: '<p>html</p>',
    });
  });

  it("doit envoyer pour de vrai si MAILTRAP_USE_SANDBOX n'est pas true", async () => {
    process.env.MAILTRAP_USE_SANDBOX = 'false';

    await sendMail(mail);

    expect(Client).toHaveBeenCalledWith({ token: 'fausse-cle-de-test', sandbox: false, sandboxId: undefined });
  });

  it("doit utiliser MAIL_FROM pour l'expéditeur", async () => {
    process.env.MAIL_FROM = 'emargement@centre.fr';

    await sendMail(mail);

    expect(send.mock.calls[0][0].from.email).toBe('emargement@centre.fr');
  });

  it('doit refuser si MAILTRAP_API_KEY manque', async () => {
    delete process.env.MAILTRAP_API_KEY;

    await expect(sendMail(mail)).rejects.toThrow('MAILTRAP_API_KEY manquant dans le .env');
    expect(send).not.toHaveBeenCalled();
  });

  it('doit refuser si le sandbox est activé sans MAILTRAP_SANDBOX_ID', async () => {
    delete process.env.MAILTRAP_SANDBOX_ID;

    await expect(sendMail(mail)).rejects.toThrow('MAILTRAP_SANDBOX_ID manquant dans le .env');
  });

  it("doit faire remonter l'erreur si Mailtrap refuse l'envoi", async () => {
    send.mockRejectedValueOnce(new Error('Unauthorized'));

    await expect(sendMail(mail)).rejects.toThrow('Unauthorized');
  });
});
