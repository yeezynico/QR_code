import { readFile } from 'node:fs/promises';
import { pool } from './db.js';

// Crée les tables qui manquent, à chaque démarrage du back (décidé le 2026-12-17).
// Joue db/init.sql : toutes ses commandes sont en « IF NOT EXISTS », donc rien n'est effacé
// et une table qui existe déjà n'est pas modifiée.
const INIT_SQL = new URL('../../db/init.sql', import.meta.url);

export async function createMissingTables() {
  const sql = await readFile(INIT_SQL, 'utf8');
  await pool.query(sql);
}
