import { pool } from './db.js';

// Requêtes SQL de la table sessions.

export interface Session {
  id: number;
  subject: string;
  teacher_id: number;
  class_id: number;
  start_at: Date;
  end_at: Date;
}

// Ce que le controller envoie pour créer une session
export type SessionToCreate = Omit<Session, 'id'>;

// Champs modifiables d'une session
export type SessionToUpdate = Pick<Session, 'subject' | 'start_at' | 'end_at'>;

const COLUMNS = 'id, subject, teacher_id, class_id, start_at, end_at';

export async function findAll(): Promise<Session[]> {
  const result = await pool.query(`SELECT ${COLUMNS} FROM sessions ORDER BY start_at`);
  return result.rows;
}

export async function findByTeacher(teacherId: number): Promise<Session[]> {
  const result = await pool.query(`SELECT ${COLUMNS} FROM sessions WHERE teacher_id = $1 ORDER BY start_at`, [teacherId]);
  return result.rows;
}

export async function findByClass(classId: number): Promise<Session[]> {
  const result = await pool.query(`SELECT ${COLUMNS} FROM sessions WHERE class_id = $1 ORDER BY start_at`, [classId]);
  return result.rows;
}

export async function findById(id: number): Promise<Session | null> {
  const result = await pool.query(`SELECT ${COLUMNS} FROM sessions WHERE id = $1`, [id]);
  return result.rows[0] ?? null;
}

export async function create(session: SessionToCreate): Promise<Session> {
  const result = await pool.query(
    `INSERT INTO sessions (subject, teacher_id, class_id, start_at, end_at)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING ${COLUMNS}`,
    [session.subject, session.teacher_id, session.class_id, session.start_at, session.end_at],
  );
  return result.rows[0];
}

export async function update(id: number, session: SessionToUpdate): Promise<Session | null> {
  const result = await pool.query(
    `UPDATE sessions SET subject = $1, start_at = $2, end_at = $3
     WHERE id = $4
     RETURNING ${COLUMNS}`,
    [session.subject, session.start_at, session.end_at, id],
  );
  return result.rows[0] ?? null;
}

// Les présences et QR codes de la session sont supprimés en cascade (voir db/init.sql)
export async function remove(id: number): Promise<boolean> {
  const result = await pool.query('DELETE FROM sessions WHERE id = $1', [id]);
  return result.rowCount === 1;
}
