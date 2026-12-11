import { Router } from 'express';
import { ROLES } from '../constants/index.js';
import {
  createOpponent,
  deleteOpponent,
  listOpponents,
  updateOpponent,
  uploadOpponentLogo,
} from '../controllers/opponentController.js';
import { authorize, protect } from '../middlewares/auth.js';
import { uploadImage } from '../middlewares/upload.js';

const router = Router();
router.use(protect);

router.get('/', listOpponents);
router.post('/', authorize(ROLES.SUPER_ADMIN, ROLES.ADMIN), createOpponent);
router.put('/:id', authorize(ROLES.SUPER_ADMIN, ROLES.ADMIN), updateOpponent);
router.delete('/:id', authorize(ROLES.SUPER_ADMIN, ROLES.ADMIN), deleteOpponent);
router.post(
  '/:id/logo',
  authorize(ROLES.SUPER_ADMIN, ROLES.ADMIN),
  uploadImage.single('logo'),
  uploadOpponentLogo
);

export default router;
