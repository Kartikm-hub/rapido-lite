import { Router } from 'express';
import { z } from 'zod';
import { requireAuth, allowRoles } from '../middlewares/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { created, ok } from '../utils/response.js';
import * as rides from '../services/ride.service.js';

const router = Router(); router.use(requireAuth);
const point = z.object({ lat: z.coerce.number().min(-90).max(90), lng: z.coerce.number().min(-180).max(180), address: z.string().trim().min(2).max(300) });
const id = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid ride id');
router.post('/', allowRoles('RIDER'), asyncHandler(async (req, res) => {
  const input = z.object({ pickup: point, destination: point, paymentMethod: z.enum(['CASH', 'WALLET']).default('CASH') }).parse(req.body);
  return created(res, await rides.createRide(req.user, input), 'Ride requested');
}));
router.get('/', allowRoles('RIDER', 'CAPTAIN'), asyncHandler(async (req, res) => ok(res, { rides: await rides.listMyRides(req.user) })));
router.get('/:rideId', asyncHandler(async (req, res) => ok(res, { ride: await rides.getRide(id.parse(req.params.rideId), req.user) })));
router.post('/:rideId/cancel', allowRoles('RIDER'), asyncHandler(async (req, res) => ok(res, { ride: await rides.cancelRide(id.parse(req.params.rideId), req.user) })));
router.post('/:rideId/arrived', allowRoles('CAPTAIN'), asyncHandler(async (req, res) => ok(res, { ride: await rides.markArrived(id.parse(req.params.rideId), req.user) })));
router.post('/:rideId/start', allowRoles('CAPTAIN'), asyncHandler(async (req, res) => {
  const { otp } = z.object({ otp: z.string().regex(/^\d{4}$/, 'OTP must be exactly 4 digits') }).parse(req.body);
  return ok(res, { ride: await rides.startRide(id.parse(req.params.rideId), req.user, otp) });
}));
router.post('/:rideId/complete', allowRoles('CAPTAIN'), asyncHandler(async (req, res) => ok(res, { ride: await rides.completeRide(id.parse(req.params.rideId), req.user) })));
router.post('/:rideId/payment/request', allowRoles('CAPTAIN'), asyncHandler(async (req, res) => ok(res, { ride: await rides.requestPayment(id.parse(req.params.rideId), req.user) })));
router.post('/:rideId/payment/confirm', allowRoles('RIDER'), asyncHandler(async (req, res) => ok(res, { ride: await rides.confirmCashPayment(id.parse(req.params.rideId), req.user) })));
export default router;
