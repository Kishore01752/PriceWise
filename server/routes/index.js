import express from 'express';
import { healthHandler } from './health.js';
import { compareHandler } from './compare.js';
import { signupHandler, loginHandler } from './auth.js';
import { priceHistoryRoutes } from './priceHistory.js';
import { optionalAuth } from '../middleware/auth.js';

const router = express.Router();

const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

router.get('/health', healthHandler);
router.post('/auth/signup', asyncHandler(signupHandler));
router.post('/auth/login', asyncHandler(loginHandler));

router.use(optionalAuth);
router.post('/compare', asyncHandler(compareHandler));

priceHistoryRoutes(router);

export default router;
