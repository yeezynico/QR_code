import type { Server as HttpServer } from 'node:http';
import { Server } from 'socket.io';
import { authenticate } from './middlewares/auth.js';
import { isAllowedOrigin } from './middlewares/cors.js';
import { HttpError } from './middlewares/errorHandler.js';
import { checkCanFollowSession, sessionRoom } from './controllers/realtime.controller.js';
import type { User } from './models/users.model.js';

// Temps réel avec Socket.io (voir IA/back/temps-reel.md).
//
// Le front se connecte avec son token :   io(URL, { auth: { token } })
// puis suit une session :                 socket.emit('session:join', 45, (reponse) => ...)
// et reçoit chaque signature :            socket.on('attendance:signed', (presence) => ...)

let io: Server | null = null;

// Branche Socket.io sur le serveur HTTP (appelé une seule fois, dans index.ts)
export function createSocketServer(httpServer: HttpServer) {
  io = new Server(httpServer, {
    cors: { origin: (origin, callback) => callback(null, isAllowedOrigin(origin)) },
  });

  // Connexion : le token est obligatoire, comme pour l'API (règle 3 de IA/rules/regles-back.md)
  io.use(async (socket, next) => {
    const token = socket.handshake.auth?.token;
    if (typeof token !== 'string' || token === '') {
      log('WARN', 'connexion refusée - Non connecté : token manquant');
      return next(new Error('Non connecté : token manquant'));
    }

    try {
      socket.data.user = await authenticate(token);
      next();
    } catch (err) {
      const message = errorMessage(err);
      log(err instanceof HttpError ? 'WARN' : 'ERROR', `connexion refusée - ${message}`, undefined, err);
      next(new Error(message));
    }
  });

  io.on('connection', (socket) => {
    const user: User = socket.data.user;
    log('INFO', 'connexion', user);

    // Suivre une session en direct. Réponse : { ok: true } ou { error: "message" }
    socket.on('session:join', async (sessionId: unknown, ack?: (answer: object) => void) => {
      try {
        const id = await checkCanFollowSession(user, sessionId);
        await socket.join(sessionRoom(id));
        log('INFO', `session:join ${id}`, user);
        if (typeof ack === 'function') ack({ ok: true });
      } catch (err) {
        const message = errorMessage(err);
        log(err instanceof HttpError ? 'WARN' : 'ERROR', `session:join ${String(sessionId)} - ${message}`, user, err);
        if (typeof ack === 'function') ack({ error: message });
      }
    });

    // Arrêter de suivre une session
    socket.on('session:leave', async (sessionId: unknown, ack?: (answer: object) => void) => {
      await socket.leave(sessionRoom(Number(sessionId)));
      if (typeof ack === 'function') ack({ ok: true });
    });

    socket.on('disconnect', () => log('INFO', 'déconnexion', user));
  });

  return io;
}

// Envoie un événement à tous ceux qui suivent la session (rien si Socket.io n'est pas lancé, ex. tests de l'API)
export function emitToSession(sessionId: number, event: string, data: unknown) {
  io?.to(sessionRoom(sessionId)).emit(event, data);
}

// Ferme Socket.io (utilisé par les tests)
export async function closeSocketServer() {
  await io?.close();
  io = null;
}

// Même format que les logs de l'API (middlewares/logger.ts), sans jamais écrire le token
function log(level: 'INFO' | 'WARN' | 'ERROR', text: string, user?: User, err?: unknown) {
  const who = user ? ` user=${user.id}(${user.role})` : '';
  const line = `[${new Date().toISOString()}] ${level.padEnd(5)} SOCKET ${text}${who}`;
  if (level === 'ERROR') console.error(line, err);
  else if (level === 'WARN') console.warn(line);
  else console.log(line);
}

// Erreur prévue → son message ; erreur imprévue → message générique (le détail va dans les logs)
function errorMessage(err: unknown) {
  return err instanceof HttpError ? err.message : 'Erreur interne du serveur';
}
