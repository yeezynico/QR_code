import { pool } from './db.js';

// Requêtes SQL de la table qr_codes.

export interface QrCode {
  id: number;
  session_id: number;
  token: string;
  created_at: Date;
  expires_at: Date;
}

// QR code valide + classe de sa session (pour vérifier la classe de l'étudiant qui signe)
export type ValidQrCode = QrCode & { class_id: number };

const COLUMNS = 'id, session_id, token, created_at, expires_at';

// Le QR code encore valide le plus récent de la session, s'il y en a un
export async function findValidBySession(sessionId: number): Promise<QrCode | null> {
  const result = await pool.query(
    `SELECT ${COLUMNS} FROM qr_codes
     WHERE session_id = $1 AND expires_at > now()
     ORDER BY expires_at DESC
     LIMIT 1`,
    [sessionId],
  );
  return result.rows[0] ?? null;
}

// Le QR code correspondant au token, seulement s'il n'a pas expiré
export async function findValidByToken(token: string): Promise<ValidQrCode | null> {
  const result = await pool.query(
    `SELECT q.id, q.session_id, q.token, q.created_at, q.expires_at, s.class_id
     FROM qr_codes q
     JOIN sessions s ON s.id = q.session_id
     WHERE q.token = $1 AND q.expires_at > now()`,
    [token],
  );
  return result.rows[0] ?? null;
}

export async function create(sessionId: number, token: string, validitySeconds: number): Promise<QrCode> {
  const result = await pool.query(
    `INSERT INTO qr_codes (session_id, token, expires_at)
     VALUES ($1, $2, now() + make_interval(secs => $3))
     RETURNING ${COLUMNS}`,
    [sessionId, token, validitySeconds],
  );
  return result.rows[0];
}
