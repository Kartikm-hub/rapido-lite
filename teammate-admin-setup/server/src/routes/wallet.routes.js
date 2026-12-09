import { Router } from 'express';
import { z } from 'zod';
import { requireAuth, allowRoles } from '../middlewares/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ok } from '../utils/response.js';
import { listWallet, mockTopUp } from '../services/ledger.service.js';

const router = Router(); router.use(requireAuth, allowRoles('RIDER', 'CAPTAIN'));
router.get('/', asyncHandler(async (req, res) => ok(res, await listWallet(req.user))));
router.get('/transactions', asyncHandler(async (req, res) => ok(res, { transactions: (await listWallet(req.user)).transactions })));
router.post('/topup', allowRoles('RIDER'), asyncHandler(async (req, res) => {
  const { amountPaise } = z.object({ amountPaise: z.number().int() }).parse(req.body);
  return ok(res, await mockTopUp(req.user, amountPaise), 'Demo wallet topped up; no real payment was made');
}));
export default router;
