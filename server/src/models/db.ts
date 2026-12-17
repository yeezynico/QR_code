import pg from 'pg';

// Connexion à PostgreSQL, partagée par tous les models.
// DATABASE_URL vient du docker-compose.yml.
export const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
