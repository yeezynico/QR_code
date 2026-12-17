import type { NextFunction, Request, Response } from 'express';

// Écrit une ligne de log à la fin de chaque requête, par exemple :
//   [2026-12-17T10:00:00.000Z] INFO  POST /api/users 201 12ms user=1(admin)
//   [2026-12-17T10:00:01.000Z] WARN  GET /api/users 403 3ms user=7(student) - Accès refusé : rôle student non autorisé
// 2xx → INFO, 4xx → WARN, 5xx → ERROR.
// Le corps de la requête n'est jamais écrit (il peut contenir un mot de passe).
export function logger(req: Request, res: Response, next: NextFunction) {
  const start = Date.now();

  res.on('finish', () => {
    const status = res.statusCode;
    const user = res.locals.user ? ` user=${res.locals.user.id}(${res.locals.user.role})` : '';
    const reason = res.locals.errorMessage ? ` - ${res.locals.errorMessage}` : '';
    const text = `${req.method} ${req.originalUrl} ${status} ${Date.now() - start}ms${user}${reason}`;
    const date = new Date().toISOString();

    if (status >= 500) console.error(`[${date}] ERROR ${text}`);
    else if (status >= 400) console.warn(`[${date}] WARN  ${text}`);
    else console.log(`[${date}] INFO  ${text}`);
  });

  next();
}
