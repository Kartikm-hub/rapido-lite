import { Router } from 'express';
import { requireAuth } from '../middlewares/auth.js';
import { AppError } from '../utils/errors.js';

// OWNER: slice C - replace with ride.controller.js per SPEC.
const stub = (_req, _res, next) => next(new AppError('NOT_IMPLEMENTED', 'rides slice not implemented yet (slice C)'));
const router = Router();
router.use(requireAuth);
router.post('/', stub);
router.get('/active', stub);
router.get('/', stub);
router.get('/:id', stub);
router.post('/:id/cancel', stub);
router.post('/:id/accept', stub);
router.post('/:id/arrived', stub);
router.post('/:id/start', stub);
router.post('/:id/complete', stub);
router.post('/:id/rating', stub);
router.post('/:id/share', stub);
router.post('/:id/sos', stub);
export default router;
