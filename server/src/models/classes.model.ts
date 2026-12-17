import { pool } from './db.js';

// Requêtes SQL de la table classes.

export interface Class {
  id: number;
  name: string;
}

export async function findAll(): Promise<Class[]> {
  const result = await pool.query('SELECT id, name FROM classes ORDER BY name');
  return result.rows;
}

export async function findById(id: number): Promise<Class | null> {
  const result = await pool.query('SELECT id, name FROM classes WHERE id = $1', [id]);
  return result.rows[0] ?? null;
}

export async function create(name: string): Promise<Class> {
  const result = await pool.query('INSERT INTO classes (name) VALUES ($1) RETURNING id, name', [name]);
  return result.rows[0];
}

export async function update(id: number, name: string): Promise<Class | null> {
  const result = await pool.query('UPDATE classes SET name = $1 WHERE id = $2 RETURNING id, name', [name, id]);
  return result.rows[0] ?? null;
}

// Refusé par la base si la classe a encore des utilisateurs ou des sessions
export async function remove(id: number): Promise<boolean> {
  const result = await pool.query('DELETE FROM classes WHERE id = $1', [id]);
  return result.rowCount === 1;
}
