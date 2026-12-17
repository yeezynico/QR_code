import { Router } from 'express';
import * as authController from '../controllers/auth.controller.js';
import { requireAuth } from '../middlewares/auth.js';

// Routes /api/auth (voir IA/back/api.md)
// forgot-password et reset-password ne sont pas créées : il manque la table des jetons et l'envoi d'emails.
const router = Router();

// Le login est la seule route accessible sans être connecté
router.post('/login', authController.login);
router.post('/logout', requireAuth, authController.logout);
router.get('/me', requireAuth, authController.me);

export default router;
