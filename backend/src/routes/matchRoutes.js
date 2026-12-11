import { Router } from 'express';
import { ROLES } from '../constants/index.js';
import {
  createMatch,
  getMatchById,
  listMatches,
  startMatch,
  updateMatch,
} from '../controllers/matchController.js';
import { authorize, protect } from '../middlewares/auth.js';

const router = Router();
router.use(protect);

router.get('/', listMatches);
router.post('/', authorize(ROLES.SUPER_ADMIN, ROLES.ADMIN), createMatch);
router.get('/:id', getMatchById);
router.put('/:id', authorize(ROLES.SUPER_ADMIN, ROLES.ADMIN), updateMatch);
router.post('/:id/start', authorize(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.SCORER), startMatch);

export default router;
