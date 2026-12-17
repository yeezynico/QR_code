import { MailtrapClient } from 'mailtrap';

// Envoi d'emails avec le paquet officiel Mailtrap (voir IA/back/emails.md).
// Variables d'environnement (dans le .env, jamais dans Git) :
//   MAILTRAP_API_KEY      clé API Mailtrap (https://mailtrap.io/api-tokens)
//   MAILTRAP_USE_SANDBOX  "true" en local : les emails arrivent dans la boîte de test Mailtrap, pas chez le vrai destinataire
//   MAILTRAP_SANDBOX_ID   id de la boîte de test (seulement si MAILTRAP_USE_SANDBOX=true)
//   MAIL_FROM             adresse de l'expéditeur

export interface Mail {
  to: string;
  subject: string;
  text: string;
  html: string;
}

export async function sendMail(mail: Mail) {
  const token = process.env.MAILTRAP_API_KEY;
  if (!token) throw new Error('MAILTRAP_API_KEY manquant dans le .env');

  const sandbox = process.env.MAILTRAP_USE_SANDBOX === 'true';
  const sandboxId = Number(process.env.MAILTRAP_SANDBOX_ID);
  if (sandbox && !Number.isInteger(sandboxId)) throw new Error('MAILTRAP_SANDBOX_ID manquant dans le .env');

  const client = new MailtrapClient({ token, sandbox, sandboxId: sandbox ? sandboxId : undefined });
  await client.send({
    from: { email: process.env.MAIL_FROM ?? 'no-reply@qr-code.test', name: 'QR code - Émargement' },
    to: [{ email: mail.to }],
    subject: mail.subject,
    text: mail.text,
    html: mail.html,
  });
}
