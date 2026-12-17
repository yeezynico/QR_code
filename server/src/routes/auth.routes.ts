import { Router } from 'express';
import * as authController from '../controllers/auth.controller.js';

// Routes /api/auth (voir IA/back/api.md)
// Le login est la seule route accessible sans être connecté (pas de requireAuth).
const router = Router();

router.post('/login', authController.login);

export default router;
