import { Router } from 'express';
import { requireAuth } from '../middlewares/auth.js';
import { AppError } from '../utils/errors.js';

// OWNER: slice C - replace with wallet controller per SPEC.
const stub = (_req, _res, next) => next(new AppError('NOT_IMPLEMENTED', 'wallet slice not implemented yet (slice C)'));
const router = Router();
router.use(requireAuth);
router.get('/', stub);
router.post('/topup', stub);
export default router;
