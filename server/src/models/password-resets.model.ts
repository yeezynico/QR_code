import { pool } from './db.js';

// Requêtes SQL de la table password_reset_tokens (mot de passe oublié).
// On ne stocke jamais le jeton envoyé par email, seulement son hash SHA-256.

export async function create(userId: number, tokenHash: string, validitySeconds: number): Promise<void> {
  await pool.query(
    `INSERT INTO password_reset_tokens (user_id, token_hash, expires_at)
     VALUES ($1, $2, now() + make_interval(secs => $3))`,
    [userId, tokenHash, validitySeconds],
  );
}

// Utilise le jeton : il doit exister, ne pas avoir expiré et ne pas avoir déjà servi.
// En une seule requête, pour qu'un même jeton ne puisse pas servir deux fois en même temps.
// Renvoie l'id de l'utilisateur, ou null si le jeton n'est pas valable.
export async function use(tokenHash: string): Promise<number | null> {
  const result = await pool.query(
    `UPDATE password_reset_tokens SET used_at = now()
     WHERE token_hash = $1 AND used_at IS NULL AND expires_at > now()
     RETURNING user_id`,
    [tokenHash],
  );
  return result.rows[0]?.user_id ?? null;
}

// Après un changement de mot de passe : les autres liens encore valables de l'utilisateur ne servent plus
export async function invalidateAllForUser(userId: number): Promise<void> {
  await pool.query('UPDATE password_reset_tokens SET used_at = now() WHERE user_id = $1 AND used_at IS NULL', [userId]);
}
