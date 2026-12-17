import { afterEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import { app } from '../src/app.js';

// Le CORS est testé sur /api/health : pas besoin d'être connecté ni de base de données

afterEach(() => {
  delete process.env.CORS_ORIGIN;
  vi.restoreAllMocks();
});

describe('CORS', () => {
  it('doit autoriser le front local (http://localhost:5173) par défaut', async () => {
    vi.spyOn(console, 'log').mockImplementation(() => {});

    const res = await request(app).get('/api/health').set('Origin', 'http://localhost:5173');

    expect(res.status).toBe(200);
    expect(res.headers['access-control-allow-origin']).toBe('http://localhost:5173');
  });

  it("ne doit pas autoriser une autre origine", async () => {
    vi.spyOn(console, 'log').mockImplementation(() => {});

    const res = await request(app).get('/api/health').set('Origin', 'http://site-pirate.fr');

    expect(res.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('doit répondre à la pré-requête OPTIONS avec Authorization et les méthodes autorisées', async () => {
    vi.spyOn(console, 'log').mockImplementation(() => {});

    const res = await request(app)
      .options('/api/users')
      .set('Origin', 'http://localhost:5173')
      .set('Access-Control-Request-Method', 'PATCH')
      .set('Access-Control-Request-Headers', 'Authorization, Content-Type');

    expect(res.status).toBe(204);
    expect(res.headers['access-control-allow-origin']).toBe('http://localhost:5173');
    expect(res.headers['access-control-allow-headers']).toBe('Content-Type,Authorization');
    expect(res.headers['access-control-allow-methods']).toBe('GET,POST,PATCH,DELETE');
  });

  it('doit utiliser les origines de CORS_ORIGIN (plusieurs, séparées par des virgules)', async () => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    process.env.CORS_ORIGIN = 'https://qr-code.vercel.app, http://localhost:5173';

    const vercel = await request(app).get('/api/health').set('Origin', 'https://qr-code.vercel.app');
    const local = await request(app).get('/api/health').set('Origin', 'http://localhost:5173');

    expect(vercel.headers['access-control-allow-origin']).toBe('https://qr-code.vercel.app');
    expect(local.headers['access-control-allow-origin']).toBe('http://localhost:5173');
  });

  it("ne doit plus autoriser localhost si CORS_ORIGIN ne le contient pas", async () => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    process.env.CORS_ORIGIN = 'https://qr-code.vercel.app';

    const res = await request(app).get('/api/health').set('Origin', 'http://localhost:5173');

    expect(res.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('doit laisser passer une requête sans Origin (curl, même domaine)', async () => {
    vi.spyOn(console, 'log').mockImplementation(() => {});

    const res = await request(app).get('/api/health');

    expect(res.status).toBe(200);
  });

  it("ne doit pas autoriser les cookies (le token passe dans l'en-tête Authorization)", async () => {
    vi.spyOn(console, 'log').mockImplementation(() => {});

    const res = await request(app).get('/api/health').set('Origin', 'http://localhost:5173');

    expect(res.headers['access-control-allow-credentials']).toBeUndefined();
  });
});
