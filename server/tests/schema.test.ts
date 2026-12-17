import { afterEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { pool } from '../src/models/db.js';
import { createMissingTables } from '../src/models/schema.js';

// La base n'est jamais appelée : pool.query est simulé
vi.mock('../src/models/db.js', () => ({ pool: { query: vi.fn() } }));

const query = vi.mocked(pool.query);
const initSql = readFileSync(new URL('../db/init.sql', import.meta.url), 'utf8');

afterEach(() => {
  vi.clearAllMocks();
});

describe('createMissingTables', () => {
  it('doit jouer db/init.sql en entier', async () => {
    await createMissingTables();

    expect(query).toHaveBeenCalledTimes(1);
    expect(query).toHaveBeenCalledWith(initSql);
  });

  it("doit faire remonter l'erreur si la base ne répond pas", async () => {
    query.mockRejectedValueOnce(new Error('connect ECONNREFUSED') as never);

    await expect(createMissingTables()).rejects.toThrow('ECONNREFUSED');
  });
});

// init.sql est rejoué à chaque démarrage : une seule commande sans IF NOT EXISTS ferait planter le back
// (« relation already exists »), et une commande qui efface ferait perdre les données.
describe('db/init.sql peut être rejoué sans risque', () => {
  const commands = initSql
    .split('\n')
    .filter((line) => !line.trim().startsWith('--'))
    .join('\n');

  it('doit créer chaque table avec IF NOT EXISTS', () => {
    const tables = commands.match(/CREATE TABLE\b.*$/gim) ?? [];

    expect(tables.length).toBeGreaterThan(0);
    for (const line of tables) expect(line).toMatch(/^CREATE TABLE IF NOT EXISTS /i);
  });

  it('doit créer chaque index avec IF NOT EXISTS', () => {
    const indexes = commands.match(/CREATE (UNIQUE )?INDEX\b.*$/gim) ?? [];

    expect(indexes.length).toBeGreaterThan(0);
    for (const line of indexes) expect(line).toMatch(/^CREATE (UNIQUE )?INDEX IF NOT EXISTS /i);
  });

  it('ne doit contenir aucune commande qui efface des données', () => {
    // « ON DELETE CASCADE » est autorisé : ce n'est pas une commande, c'est une règle des clés étrangères
    expect(commands).not.toMatch(/^\s*(DROP|TRUNCATE|DELETE\s+FROM)\b/im);
  });
});
