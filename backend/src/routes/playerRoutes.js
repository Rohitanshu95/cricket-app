import { Router } from 'express';
import { ROLES } from '../constants/index.js';
import {
  createPlayer,
  createPlayersBulk,
  deletePlayer,
  getPlayerById,
  getPlayerStatistics,
  listPlayers,
  updatePlayer,
  uploadPlayerPhoto,
} from '../controllers/playerController.js';
import { authorize, protect } from '../middlewares/auth.js';
import { uploadImage } from '../middlewares/upload.js';

const router = Router();

router.use(protect);

router.get('/', listPlayers);
router.post('/', authorize(ROLES.SUPER_ADMIN, ROLES.ADMIN), createPlayer);
router.post('/bulk', authorize(ROLES.SUPER_ADMIN, ROLES.ADMIN), createPlayersBulk);
router.get('/:id', getPlayerById);
router.put('/:id', authorize(ROLES.SUPER_ADMIN, ROLES.ADMIN), updatePlayer);
router.delete('/:id', authorize(ROLES.SUPER_ADMIN, ROLES.ADMIN), deletePlayer);
router.post(
  '/:id/photo',
  authorize(ROLES.SUPER_ADMIN, ROLES.ADMIN),
  uploadImage.single('photo'),
  uploadPlayerPhoto
);
router.get('/:id/statistics', getPlayerStatistics);

export default router;
