import { Router } from 'express';
import authRoutes from './auth.routes.js';
import captainRoutes from './captains.routes.js';
import fareRoutes from './fares.routes.js';
import rideRoutes from './rides.routes.js';
import walletRoutes from './wallet.routes.js';
import trackRoutes, { transactionsRouter } from './track.routes.js';
import adminRoutes from './admin.routes.js';

const router = Router();
router.get('/', (_req, res) => res.json({ success: true, data: { name: 'rapido-lite-api', version: 'v1' } }));
router.use('/auth', authRoutes);
router.use('/captains', captainRoutes);
router.use('/fares', fareRoutes);
router.use('/rides', rideRoutes);
router.use('/wallet', walletRoutes);
router.use('/transactions', transactionsRouter);
router.use('/track', trackRoutes);
router.use('/admin', adminRoutes);

export default router;
