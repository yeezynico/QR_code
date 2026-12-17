import { pool } from './db.js';

// Requêtes SQL de la table users.

export type Role = 'admin' | 'teacher' | 'student';

export interface User {
  id: number;
  last_name: string;
  first_name: string;
  email: string;
  role: Role;
  class_id: number | null;
}

// Ce que le controller envoie pour créer ou modifier un utilisateur
export type UserToSave = Omit<User, 'id'> & { password_hash: string | null };

// Colonnes renvoyées : jamais password_hash
const COLUMNS = 'id, last_name, first_name, email, role, class_id';

export async function findAll(): Promise<User[]> {
  const result = await pool.query(`SELECT ${COLUMNS} FROM users ORDER BY last_name, first_name`);
  return result.rows;
}

export async function findStudentsByClass(classId: number): Promise<User[]> {
  const result = await pool.query(
    `SELECT ${COLUMNS} FROM users WHERE role = 'student' AND class_id = $1 ORDER BY last_name, first_name`,
    [classId],
  );
  return result.rows;
}

export async function findById(id: number): Promise<User | null> {
  const result = await pool.query(`SELECT ${COLUMNS} FROM users WHERE id = $1`, [id]);
  return result.rows[0] ?? null;
}

// Pour le login uniquement : renvoie aussi password_hash, pour le comparer au mot de passe saisi.
// Ce résultat ne doit JAMAIS être renvoyé tel quel dans une réponse.
export async function findByEmailWithPassword(email: string): Promise<(User & { password_hash: string }) | null> {
  const result = await pool.query(`SELECT ${COLUMNS}, password_hash FROM users WHERE email = $1`, [email]);
  return result.rows[0] ?? null;
}

export async function findByEmail(email: string): Promise<User | null> {
  const result = await pool.query(`SELECT ${COLUMNS} FROM users WHERE email = $1`, [email]);
  return result.rows[0] ?? null;
}

// Pour « mot de passe oublié » : change seulement le mot de passe
export async function updatePassword(id: number, passwordHash: string): Promise<boolean> {
  const result = await pool.query('UPDATE users SET password_hash = $1 WHERE id = $2', [passwordHash, id]);
  return result.rowCount === 1;
}

export async function create(user: UserToSave): Promise<User> {
  const result = await pool.query(
    `INSERT INTO users (last_name, first_name, email, role, class_id, password_hash)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING ${COLUMNS}`,
    [user.last_name, user.first_name, user.email, user.role, user.class_id, user.password_hash],
  );
  return result.rows[0];
}

// password_hash à null = on garde l'ancien mot de passe
export async function update(id: number, user: UserToSave): Promise<User | null> {
  const result = await pool.query(
    `UPDATE users
     SET last_name = $1, first_name = $2, email = $3, role = $4, class_id = $5,
         password_hash = COALESCE($6, password_hash)
     WHERE id = $7
     RETURNING ${COLUMNS}`,
    [user.last_name, user.first_name, user.email, user.role, user.class_id, user.password_hash, id],
  );
  return result.rows[0] ?? null;
}

// Les sessions et présences de l'utilisateur sont supprimées en cascade (voir db/init.sql)
export async function remove(id: number): Promise<boolean> {
  const result = await pool.query('DELETE FROM users WHERE id = $1', [id]);
  return result.rowCount === 1;
}
