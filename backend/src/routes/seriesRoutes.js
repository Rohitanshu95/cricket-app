import { Router } from 'express';
import { ROLES } from '../constants/index.js';
import {
  createSeries,
  deleteSeries,
  getSeriesById,
  listSeries,
  setSeriesParticipants,
  updateSeries,
} from '../controllers/seriesController.js';
import { authorize, protect } from '../middlewares/auth.js';

const router = Router();
router.use(protect);

router.get('/', listSeries);
router.post('/', authorize(ROLES.SUPER_ADMIN, ROLES.ADMIN), createSeries);
router.get('/:id', getSeriesById);
router.put('/:id', authorize(ROLES.SUPER_ADMIN, ROLES.ADMIN), updateSeries);
router.delete('/:id', authorize(ROLES.SUPER_ADMIN, ROLES.ADMIN), deleteSeries);
router.post('/:id/participants', authorize(ROLES.SUPER_ADMIN, ROLES.ADMIN), setSeriesParticipants);

export default router;
