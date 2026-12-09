import { Router } from 'express';
import { requireAuth } from '../middlewares/auth.js';
import { requireRole } from '../middlewares/role.js';
import { validate } from '../middlewares/validate.js';
import { onboardSchema, statusSchema, nearbyQuerySchema } from '../validators/captain.validators.js';
import { onboard, me, setStatus, earnings, nearby } from '../controllers/captain.controller.js';
import { uploadDocs } from '../middlewares/upload.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();
router.get('/nearby', validate({ query: nearbyQuerySchema }), asyncHandler(nearby));
router.post(
  '/onboard',
  requireAuth,
  requireRole('CAPTAIN'),
  uploadDocs.array('docs', 3),
  asyncHandler(onboard)
);
router.get('/me', requireAuth, requireRole('CAPTAIN'), asyncHandler(me));
router.get('/me/earnings', requireAuth, requireRole('CAPTAIN'), asyncHandler(earnings));
router.patch('/me/status', requireAuth, requireRole('CAPTAIN'), validate({ body: statusSchema }), asyncHandler(setStatus));
export default router;
