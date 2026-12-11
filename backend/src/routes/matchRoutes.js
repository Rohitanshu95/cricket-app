import { Router } from 'express';
import { ROLES } from '../constants/index.js';
import {
  createMatch,
  getMatchById,
  listMatches,
  startMatch,
  updateMatch,
} from '../controllers/matchController.js';
import {
  fetchScorecard,
  nextInnings,
  patchDelivery,
  postDelivery,
} from '../controllers/scoringController.js';
import { authorize, protect } from '../middlewares/auth.js';

const router = Router();
router.use(protect);

router.get('/', listMatches);
router.post('/', authorize(ROLES.SUPER_ADMIN, ROLES.ADMIN), createMatch);
router.get('/:id', getMatchById);
router.put('/:id', authorize(ROLES.SUPER_ADMIN, ROLES.ADMIN), updateMatch);
router.post('/:id/start', authorize(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.SCORER), startMatch);
router.get('/:id/scorecard', fetchScorecard);
router.post('/:id/deliveries', authorize(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.SCORER), postDelivery);
router.patch(
  '/:id/deliveries/:deliveryId',
  authorize(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.SCORER),
  patchDelivery
);
router.post(
  '/:id/innings/next',
  authorize(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.SCORER),
  nextInnings
);

export default router;
