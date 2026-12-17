import { Router } from 'express';
import * as attendancesController from '../controllers/attendances.controller.js';
import { requireAuth, requireRole } from '../middlewares/auth.js';

// Routes /api/attendances (voir IA/back/api.md)
// PATCH /api/attendances/:id (corriger une présence) n'est pas créée : « à décider ».
const router = Router();

router.use(requireAuth);

router.post('/', requireRole('student'), attendancesController.sign);

export default router;
