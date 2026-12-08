import express from 'express';
import {
  chatWithAI,
  clearAIHistory,
  getAIHistory,
} from '../controllers/aiController.js';
import { aiRateLimiter } from '../middleware/aiRateLimit.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/roleMiddleware.js';

const router = express.Router();

router.use(protect, authorizeRoles('farmer'));

router.post('/chat', aiRateLimiter, chatWithAI);
router.get('/history', getAIHistory);
router.delete('/history', clearAIHistory);

export default router;
