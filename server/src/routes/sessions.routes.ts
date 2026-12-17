import { Router } from 'express';
import * as sessionsController from '../controllers/sessions.controller.js';
import * as qrCodesController from '../controllers/qr-codes.controller.js';
import * as attendancesController from '../controllers/attendances.controller.js';
import { requireAuth, requireRole } from '../middlewares/auth.js';

// Routes /api/sessions (voir IA/back/api.md et IA/back/droits-par-role.md)
// Un teacher n'agit que sur ses sessions : vérifié dans le controller (getSessionFor).
const router = Router();

// Toutes les routes sessions demandent d'être connecté (401 sinon)
router.use(requireAuth);

router.get('/', requireRole('admin', 'teacher', 'student'), sessionsController.list);
router.get('/:id', requireRole('admin', 'teacher'), sessionsController.getOne);
router.post('/', requireRole('teacher'), sessionsController.create);
router.patch('/:id', requireRole('teacher'), sessionsController.update);
router.delete('/:id', requireRole('teacher'), sessionsController.remove);

router.get('/:id/qr-code', requireRole('teacher'), qrCodesController.getForSession);
router.get('/:id/attendances', requireRole('admin', 'teacher'), attendancesController.listForSession);

export default router;
