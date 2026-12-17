import { Router } from 'express';
import * as usersController from '../controllers/users.controller.js';
import { requireAuth, requireRole } from '../middlewares/auth.js';

// Routes /api/users (voir IA/back/api.md et IA/back/droits-par-role.md)
// PATCH /api/users/me n'est pas créée : « à décider ».
const router = Router();

// Toutes les routes users demandent d'être connecté (401 sinon)
router.use(requireAuth);

router.get('/', requireRole('admin', 'teacher'), usersController.list);
router.get('/:id', requireRole('admin'), usersController.getOne);
router.post('/', requireRole('admin'), usersController.create);
router.patch('/:id', requireRole('admin'), usersController.update);
router.delete('/:id', requireRole('admin'), usersController.remove);

export default router;
