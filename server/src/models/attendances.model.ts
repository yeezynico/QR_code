import { pool } from './db.js';

// Requêtes SQL de la table attendances.
// « Pas signé » = status 'absent' et signed_at vide (valeur par défaut quand le QR code est lancé).

export type AttendanceStatus = 'present' | 'absent' | 'late';

export interface Attendance {
  id: number;
  session_id: number;
  student_id: number;
  status: AttendanceStatus;
  signed_at: Date | null;
}

// Ligne de la feuille d'émargement : la présence + le nom de l'étudiant
export type SheetLine = Attendance & { last_name: string; first_name: string };

// Ligne de l'historique d'un étudiant : la présence + la session
export type HistoryLine = Attendance & { subject: string; start_at: Date; end_at: Date };

const COLUMNS = 'a.id, a.session_id, a.student_id, a.status, a.signed_at';

// Crée une ligne « pas signé » pour chaque étudiant de la classe qui n'en a pas encore
export async function createNotSignedForClass(sessionId: number, classId: number): Promise<void> {
  await pool.query(
    `INSERT INTO attendances (session_id, student_id, status, signed_at)
     SELECT $1, id, 'absent', NULL FROM users WHERE role = 'student' AND class_id = $2
     ON CONFLICT (session_id, student_id) DO NOTHING`,
    [sessionId, classId],
  );
}

// Passe la présence à 'present'. Renvoie null si l'étudiant avait déjà signé.
export async function sign(sessionId: number, studentId: number): Promise<Attendance | null> {
  const result = await pool.query(
    `INSERT INTO attendances AS a (session_id, student_id, status, signed_at)
     VALUES ($1, $2, 'present', now())
     ON CONFLICT (session_id, student_id)
     DO UPDATE SET status = 'present', signed_at = now()
     WHERE a.signed_at IS NULL
     RETURNING ${COLUMNS}`,
    [sessionId, studentId],
  );
  return result.rows[0] ?? null;
}

export async function findBySession(sessionId: number): Promise<SheetLine[]> {
  const result = await pool.query(
    `SELECT ${COLUMNS}, u.last_name, u.first_name
     FROM attendances a
     JOIN users u ON u.id = a.student_id
     WHERE a.session_id = $1
     ORDER BY u.last_name, u.first_name`,
    [sessionId],
  );
  return result.rows;
}

export async function findByStudent(studentId: number): Promise<HistoryLine[]> {
  const result = await pool.query(
    `SELECT ${COLUMNS}, s.subject, s.start_at, s.end_at
     FROM attendances a
     JOIN sessions s ON s.id = a.session_id
     WHERE a.student_id = $1
     ORDER BY s.start_at DESC`,
    [studentId],
  );
  return result.rows;
}
