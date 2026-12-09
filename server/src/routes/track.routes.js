import { Router } from 'express';
import { requireAuth } from '../middlewares/auth.js';
import { AppError } from '../utils/errors.js';

// OWNER: slice C - public read-only share tracking, no auth.
const stub = (_req, _res, next) => next(new AppError('NOT_IMPLEMENTED', 'track slice not implemented yet (slice C)'));
const router = Router();
router.get('/:token', stub);
export default router;

export const transactionsRouter = Router();
transactionsRouter.use(requireAuth);
transactionsRouter.get('/', (_req, _res, next) => next(new AppError('NOT_IMPLEMENTED', 'transactions slice not implemented yet (slice C)')));
