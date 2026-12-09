import { Router } from 'express';
import { z } from 'zod';
import { User } from '../models/User.js';
import { Ride } from '../models/Ride.js';
import { PlatformSettings } from '../models/PlatformSettings.js';
import { requireAuth, allowRoles } from '../middlewares/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ok } from '../utils/response.js';
import { ApiError } from '../utils/ApiError.js';
import { sanitizeUser } from '../services/auth.service.js';
import { latestLocation } from '../services/location.service.js';

const router = Router(); router.use(requireAuth, allowRoles('ADMIN'));
router.get('/captains', asyncHandler(async (req, res) => {
  const status = ['PENDING', 'APPROVED', 'REJECTED'].includes(req.query.status) ? req.query.status : undefined;
  const rows = await User.find({ role: 'CAPTAIN', ...(status ? { captainStatus: status } : {}) }).sort({ createdAt: -1 }).limit(200);
  return ok(res, { captains: rows.map(sanitizeUser) });
}));
router.patch('/captains/:id', asyncHandler(async (req, res) => {
  const { decision } = z.object({ decision: z.enum(['APPROVED', 'REJECTED']) }).parse(req.body);
  const user = await User.findOne({ _id: req.params.id, role: 'CAPTAIN' });
  if (!user) throw ApiError.notFound('Captain application not found');
  if (decision === 'APPROVED' && !user.bike?.plate) throw ApiError.conflict('PROFILE_INCOMPLETE', 'Captain must submit bike details before approval');
  user.captainStatus = decision; user.onlineStatus = 'OFFLINE'; await user.save();
  return ok(res, { user: sanitizeUser(user) }, `Captain ${decision.toLowerCase()}`);
}));
router.get('/stats', asyncHandler(async (_req, res) => {
  const [riders, captains, pendingCaptains, onlineCaptains, rides, completedRides, earnings] = await Promise.all([
    User.countDocuments({ role: 'RIDER' }), User.countDocuments({ role: 'CAPTAIN', captainStatus: 'APPROVED' }),
    User.countDocuments({ role: 'CAPTAIN', captainStatus: 'PENDING' }), User.countDocuments({ role: 'CAPTAIN', onlineStatus: 'ONLINE' }),
    Ride.countDocuments(), Ride.countDocuments({ status: 'COMPLETED' }), Ride.aggregate([{ $match: { paymentStatus: 'PAID' } }, { $group: { _id: null, paise: { $sum: '$farePaise' } } }]),
  ]);
  return ok(res, { riders, captains, pendingCaptains, onlineCaptains, rides, completedRides, grossFaresPaise: earnings[0]?.paise || 0 });
}));
router.get('/rides', asyncHandler(async (_req, res) => {
  const records = await Ride.find().sort({ createdAt: -1 }).limit(100).populate('riderId', 'name phone').populate('captainId', 'name phone bike');
  return ok(res, { rides: records.map((ride) => ({ id: String(ride._id), status: ride.status, pickup: ride.pickup, destination: ride.destination, farePaise: ride.farePaise, createdAt: ride.createdAt, rider: ride.riderId, captain: ride.captainId, paymentStatus: ride.paymentStatus })) });
}));
router.get('/settings', asyncHandler(async (_req, res) => {
  const settings = await PlatformSettings.findOneAndUpdate({ key: 'default' }, { $setOnInsert: { key: 'default' } }, { upsert: true, new: true });
  return ok(res, { settings });
}));
router.patch('/settings', asyncHandler(async (req, res) => {
  const input = z.object({ baseFarePaise: z.number().int().min(0), perKmPaise: z.number().int().min(0), perMinutePaise: z.number().int().min(0), minimumFarePaise: z.number().int().min(0), captainSharePercent: z.number().min(0).max(100), surgeCap: z.number().min(1).max(3).default(1.5) }).parse(req.body);
  const settings = await PlatformSettings.findOneAndUpdate({ key: 'default' }, { $set: input, $setOnInsert: { key: 'default' } }, { upsert: true, new: true });
  return ok(res, { settings });
}));
router.get('/live', asyncHandler(async (_req, res) => {
  const captains = await User.find({ role: 'CAPTAIN', onlineStatus: { $in: ['ONLINE', 'ON_TRIP'] } });
  return ok(res, { captains: captains.map((c) => ({ id: String(c._id), name: c.name, status: c.onlineStatus, location: latestLocation(c) })) });
}));
export default router;
