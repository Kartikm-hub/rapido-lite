import { Router } from 'express';
import { requireAuth } from '../middlewares/auth.js';
import { requireRole } from '../middlewares/role.js';
import { validate } from '../middlewares/validate.js';
import { settingsPatchSchema, patchCaptainSchema } from '../validators/admin.validators.js';
import { getSettingsCtrl, patchSettings, live, stats, patchCaptain } from '../controllers/admin.controller.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();
router.use(requireAuth, requireRole('ADMIN'));
router.get('/settings', asyncHandler(getSettingsCtrl));
router.patch('/settings', validate({ body: settingsPatchSchema }), asyncHandler(patchSettings));
router.get('/live', asyncHandler(live));
router.get('/stats', asyncHandler(stats));
router.patch('/captains/:id', validate({ body: patchCaptainSchema }), asyncHandler(patchCaptain));
export default router;
