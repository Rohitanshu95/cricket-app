import { Router } from 'express';
import { getLeaderboard } from '../controllers/performanceController.js';
import { protect } from '../middlewares/auth.js';

const router = Router();
router.use(protect);

router.get('/', getLeaderboard);

export default router;
