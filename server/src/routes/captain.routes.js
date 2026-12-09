import { Router } from 'express';
import { z } from 'zod';
import { User } from '../models/User.js';
import { requireAuth, allowRoles } from '../middlewares/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ok } from '../utils/response.js';
import { ApiError } from '../utils/ApiError.js';
import { sanitizeUser } from '../services/auth.service.js';
import { listMyRides } from '../services/ride.service.js';
import { acceptOffer, declineOffer, pendingOffersForCaptain } from '../services/dispatch.service.js';
import { publishCaptainLocation, removeCaptainFromGeo } from '../services/location.service.js';
import { geoAdd } from '../services/cache.service.js';
import { geohash } from '../services/surge.service.js';

const router = Router(); router.use(requireAuth, allowRoles('CAPTAIN'));
const rideId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid ride id');
router.get('/offers', (req, res) => ok(res, { offers: pendingOffersForCaptain(req.user._id) }));
router.post('/offers/:rideId/accept', asyncHandler(async (req, res) => {
  const result = await acceptOffer(rideId.parse(req.params.rideId), req.user._id);
  if (!result) throw ApiError.conflict('OFFER_UNAVAILABLE', 'This offer expired or was accepted by another captain');
  return ok(res, { ride: result });
}));
router.post('/offers/:rideId/decline', asyncHandler(async (req, res) => {
  if (!declineOffer(rideId.parse(req.params.rideId), req.user._id)) throw ApiError.conflict('OFFER_UNAVAILABLE', 'This offer is no longer available');
  return ok(res, { declined: true });
}));
router.patch('/location', asyncHandler(async (req, res) => {
  const point = z.object({ lat: z.number().min(-90).max(90), lng: z.number().min(-180).max(180) }).parse(req.body);
  const published = await publishCaptainLocation(req.user._id, point.lat, point.lng);
  if (!published) throw ApiError.conflict('CAPTAIN_OFFLINE', 'Go online before sharing your location');
  return ok(res, { user: { ...sanitizeUser(published.captain), location: published.location } });
}));
router.patch('/onboarding', asyncHandler(async (req, res) => {
  const input = z.object({ make: z.string().trim().min(2), model: z.string().trim().min(1), color: z.string().trim().min(2), plate: z.string().trim().min(4).max(20) }).parse(req.body);
  const user = await User.findByIdAndUpdate(req.user._id, { $set: { bike: input, captainStatus: 'PENDING', onlineStatus: 'OFFLINE' } }, { new: true });
  void removeCaptainFromGeo(String(user._id));
  return ok(res, { user: sanitizeUser(user) }, 'Captain application submitted for admin review');
}));
router.patch('/status', asyncHandler(async (req, res) => {
  const point = z.object({
    lat: z.number().min(-90).max(90),
    lng: z.number().min(-180).max(180),
  });
  const input = z.object({ online: z.boolean(), location: point.optional() }).parse(req.body);
  const user = await User.findById(req.user._id);
  if (user.captainStatus !== 'APPROVED') throw ApiError.forbidden('Admin approval is required before going online');
  if (user.currentRideId) throw ApiError.conflict('RIDE_IN_PROGRESS', 'Complete your active ride before changing availability');
  if (input.online && !input.location) throw ApiError.badRequest('Current location is required to go online');
  user.onlineStatus = input.online ? 'ONLINE' : 'OFFLINE';
  if (input.online) {
    user.location = { ...input.location, updatedAt: new Date(), cell: geohash(input.location) };
    void geoAdd(String(user._id), input.location.lat, input.location.lng);
  } else {
    void removeCaptainFromGeo(String(user._id));
  }
  await user.save();
  return ok(res, { user: sanitizeUser(user) });
}));
router.get('/me', (req, res) => ok(res, { user: sanitizeUser(req.user) }));
router.get('/rides', asyncHandler(async (req, res) => ok(res, { rides: await listMyRides(req.user) })));
export default router;
