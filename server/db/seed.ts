// Crée les comptes de test, pour pouvoir se connecter en local.
// Lancer : docker compose exec server npm run seed
//
// ⚠️ Mots de passe connus de tous (12345678) : uniquement en local, JAMAIS sur la base en ligne.
// Le script peut être relancé sans risque : un compte qui existe déjà n'est pas recréé.

import bcrypt from 'bcrypt';
import { pool } from '../src/models/db.js';

if (process.env.NODE_ENV === 'production') {
  console.error('Seed refusée : elle ne doit pas être lancée en production.');
  process.exit(1);
}

const PASSWORD = '12345678';

const passwordHash = await bcrypt.hash(PASSWORD, 10);

// Une classe pour le compte test (un student doit avoir une classe)
await pool.query(`INSERT INTO classes (name) VALUES ('Classe test') ON CONFLICT (name) DO NOTHING`);
const classResult = await pool.query(`SELECT id FROM classes WHERE name = 'Classe test'`);
const classId = classResult.rows[0].id;

// Admin : se connecte avec admin@test.fr / 12345678
await pool.query(
  `INSERT INTO users (last_name, first_name, email, password_hash, role, class_id)
   VALUES ('Admin', 'Admin', 'admin@test.fr', $1, 'admin', NULL)
   ON CONFLICT (email) DO NOTHING`,
  [passwordHash],
);

// Étudiant de test : se connecte avec test@test.fr / 12345678
await pool.query(
  `INSERT INTO users (last_name, first_name, email, password_hash, role, class_id)
   VALUES ('Test', 'Test', 'test@test.fr', $1, 'student', $2)
   ON CONFLICT (email) DO NOTHING`,
  [passwordHash, classId],
);

console.log('Seed terminée : admin@test.fr / 12345678 (admin) et test@test.fr / 12345678 (student, Classe test)');
await pool.end();
