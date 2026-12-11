import { Router } from 'express';
import { ROLES } from '../constants/index.js';
import { generateTeams, toggleTeamLock, transferPlayer } from '../controllers/teamController.js';
import { authorize, protect } from '../middlewares/auth.js';

const router = Router();
router.use(protect);

router.post('/generate', authorize(ROLES.SUPER_ADMIN, ROLES.ADMIN), generateTeams);
router.patch('/:seriesId/transfer', authorize(ROLES.SUPER_ADMIN, ROLES.ADMIN), transferPlayer);
router.patch('/:seriesId/lock', authorize(ROLES.SUPER_ADMIN, ROLES.ADMIN), toggleTeamLock);

export default router;
