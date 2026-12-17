import { Router } from 'express';
import * as classesController from '../controllers/classes.controller.js';
import { requireAuth, requireRole } from '../middlewares/auth.js';

// Routes /api/classes (voir IA/back/api.md et IA/back/droits-par-role.md)
const router = Router();

router.use(requireAuth);

router.get('/', requireRole('admin'), classesController.list);
router.get('/:id', requireRole('admin', 'teacher', 'student'), classesController.getOne);
router.post('/', requireRole('admin'), classesController.create);
router.patch('/:id', requireRole('admin'), classesController.update);
router.delete('/:id', requireRole('admin'), classesController.remove);

export default router;
