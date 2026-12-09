import { Router } from 'express';
import healthRoutes from './health.routes.js';
import authRoutes from './auth.routes.js';
import captainRoutes from './captain.routes.js';
import adminRoutes from './admin.routes.js';
import rideRoutes from './ride.routes.js';
import mapRoutes from './map.routes.js';
import walletRoutes from './wallet.routes.js';
import { authLimiter, bookingLimiter } from '../middlewares/rateLimiters.js';

const router = Router();

router.use('/health', healthRoutes);
router.use('/auth', authLimiter, authRoutes);
router.use('/captains', captainRoutes);
router.use('/admin', adminRoutes);
router.use('/rides', bookingLimiter, rideRoutes);
router.use('/map', mapRoutes);
router.use('/wallet', walletRoutes);

export default router;
