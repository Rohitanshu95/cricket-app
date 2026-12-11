import { Router } from 'express';
import {
  getMonthlyPerformance,
  getTeamComparison,
  getWeeklyPerformance,
} from '../controllers/performanceController.js';
import { protect } from '../middlewares/auth.js';

const router = Router();
router.use(protect);

router.get('/weekly', getWeeklyPerformance);
router.get('/monthly', getMonthlyPerformance);
router.get('/team-comparison', getTeamComparison);

export default router;
