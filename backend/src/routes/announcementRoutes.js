import { Router } from 'express';
import { ROLES } from '../constants/index.js';
import {
  createAnnouncement,
  deleteAnnouncement,
  listAnnouncements,
} from '../controllers/announcementController.js';
import { authorize, protect } from '../middlewares/auth.js';

const router = Router();
router.use(protect);

router.get('/', listAnnouncements);
router.post('/', authorize(ROLES.SUPER_ADMIN, ROLES.ADMIN), createAnnouncement);
router.delete('/:id', authorize(ROLES.SUPER_ADMIN, ROLES.ADMIN), deleteAnnouncement);

export default router;
