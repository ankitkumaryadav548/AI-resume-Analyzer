import express from 'express';
import { startSession, submitAnswer, getReport } from '../controllers/interviewController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/start', protect, startSession);
router.post('/answer', protect, submitAnswer);
router.get('/report/:sessionId', protect, getReport);

export default router;
