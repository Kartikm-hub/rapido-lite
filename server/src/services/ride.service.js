import { createHash, randomInt } from 'node:crypto';
import { Ride } from '../models/Ride.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { routeBetween, haversineKm } from './routing.service.js';
import { estimateFare } from './fare.service.js';
import { startDispatch, stopDispatch } from './dispatch.service.js';
import { getIo, rooms } from '../realtime/index.js';
import { reserveRideFare, refundRideFare, settleCaptainEarning } from './ledger.service.js';

const hash = (value) => createHash('sha256').update(String(value)).digest('hex');
const id = (v) => String(v?._id ?? v);

// Route polylines are only needed while a ride is actionable; skip them for closed history.
const needsRouteLine = (ride) => ['REQUESTED', 'ACCEPTED', 'ARRIVED', 'STARTED'].includes(ride.status) || (ride.status === 'COMPLETED' && ride.paymentStatus !== 'PAID');

async function present(ride, viewer, { captain, includeRoute = true } = {}) {
  const isRider = id(viewer) === id(ride.riderId);
  let cap = captain ?? null;
  if (!cap && ride.captainId && isRider) {
    const c = await User.findById(ride.captainId).lean();
    if (c) cap = { id: String(c._id), name: c.name, phone: c.phone, bike: c.bike, location: c.location };
  }
  return { id: String(ride._id), status: ride.status, pickup: ride.pickup, destination: ride.destination, ...(includeRoute ? { routeLine: ride.routeLine } : {}), distanceKm: ride.distanceKm, etaMinutes: ride.etaMinutes, farePaise: ride.farePaise, surgeMultiplier: ride.surgeMultiplier || 1, paymentMethod: ride.paymentMethod, paymentStatus: ride.paymentStatus, ...(isRider ? { captain: cap } : {}), createdAt: ride.createdAt, completedAt: ride.completedAt };
}

export async function createRide(rider, input) {
  if (await Ride.exists({ riderId: rider._id, status: { $in: ['REQUESTED', 'ACCEPTED', 'ARRIVED', 'STARTED'] } })) throw ApiError.conflict('ACTIVE_RIDE', 'Finish or cancel your current ride first');
  const route = await routeBetween(input.pickup, input.destination);
  const { farePaise, surgeMultiplier, surgeCell } = await estimateFare(route.distanceKm, route.etaMinutes, input.pickup);
  const otp = String(randomInt(1000, 10000));
  const paymentMethod = input.paymentMethod || 'CASH';
  const ride = await Ride.create({ riderId: rider._id, pickup: input.pickup, destination: input.destination, routeLine: route.routeLine, distanceKm: route.distanceKm, etaMinutes: route.etaMinutes, farePaise, surgeMultiplier, surgeCell, otpHash: hash(otp), paymentMethod, paymentStatus: paymentMethod === 'WALLET' ? 'RESERVED' : 'PENDING' });
  if (paymentMethod === 'WALLET') {
    try { await reserveRideFare(ride, rider); }
    catch (error) { await Ride.deleteOne({ _id: ride._id }); throw error; }
  }
  getIo()?.to(rooms.user(rider._id)).emit('ride:update', { rideId: String(ride._id), status: ride.status, otp, pickup: ride.pickup, destination: ride.destination, routeLine: ride.routeLine, farePaise, distanceKm: ride.distanceKm, etaMinutes: ride.etaMinutes });
  void startDispatch(ride._id);
  return { ...(await present(ride, rider)), otp, routeSource: route.source };
}

export async function listMyRides(user) {
  const rides = await Ride.find(user.role === 'RIDER' ? { riderId: user._id } : { captainId: user._id }).sort({ createdAt: -1 }).limit(25).lean();
  const captainIds = user.role === 'RIDER' ? [...new Set(rides.map((r) => r.captainId).filter(Boolean).map(String))] : [];
  const captains = captainIds.length ? await User.find({ _id: { $in: captainIds } }).select('name phone bike location').lean() : [];
  const captainMap = new Map(captains.map((c) => [String(c._id), { id: String(c._id), name: c.name, phone: c.phone, bike: c.bike, location: c.location }]));
  return Promise.all(rides.map((ride) => present(ride, user, { captain: captainMap.get(String(ride.captainId)), includeRoute: needsRouteLine(ride) })));
}

export async function getRide(rideId, user) {
  const ride = await Ride.findById(rideId);
  if (!ride) throw ApiError.notFound('Ride not found');
  if (id(user) !== id(ride.riderId) && id(user) !== id(ride.captainId) && user.role !== 'ADMIN') throw ApiError.forbidden();
  return present(ride, user);
}

async function assignedRide(rideId, captain, status) {
  const ride = await Ride.findOne({ _id: rideId, captainId: captain._id, status });
  if (!ride) throw ApiError.conflict('INVALID_RIDE_STATE', `Ride must be ${status.toLowerCase()}`);
  return ride;
}

export async function markArrived(rideId, captain) {
  const ride = await assignedRide(rideId, captain, 'ACCEPTED');
  if (!captain.location?.updatedAt || Date.now() - captain.location.updatedAt.getTime() > 30000 || haversineKm(captain.location, ride.pickup) > 0.2) throw ApiError.conflict('TOO_FAR_FROM_PICKUP', 'Move within 200 metres of pickup before marking arrived');
  ride.status = 'ARRIVED'; await ride.save();
  getIo()?.to(rooms.user(ride.riderId)).emit('ride:update', { rideId: String(ride._id), status: ride.status });
  return present(ride, captain);
}

export async function startRide(rideId, captain, otp) {
  const ride = await Ride.findById(rideId).select('+otpHash');
  if (!ride || id(ride.captainId) !== id(captain)) throw ApiError.notFound('Ride not found');
  if (ride.status !== 'ARRIVED') throw ApiError.conflict('INVALID_RIDE_STATE', 'Captain must mark arrived first');
  if (hash(otp) !== ride.otpHash) throw ApiError.badRequest('That OTP does not match');
  ride.status = 'STARTED'; ride.otpHash = undefined; await ride.save();
  getIo()?.to(rooms.user(ride.riderId)).emit('ride:update', { rideId: String(ride._id), status: ride.status });
  return present(ride, captain);
}

export async function completeRide(rideId, captain) {
  const ride = await Ride.findOneAndUpdate({ _id: rideId, captainId: captain._id, status: 'STARTED' },
    [{ $set: { status: 'COMPLETED', completedAt: new Date(), paymentStatus: { $cond: [{ $eq: ['$paymentMethod', 'WALLET'] }, 'PAID', '$paymentStatus'] } } }], { new: true });
  if (!ride) throw ApiError.conflict('INVALID_RIDE_STATE', 'Only a started ride can be completed');
  await User.updateOne({ _id: captain._id, currentRideId: ride._id }, { $set: { onlineStatus: 'OFFLINE', currentRideId: null }, $inc: { completedRides: 1 } });
  if (ride.paymentMethod === 'WALLET') await settleCaptainEarning(ride);
  const payload = { rideId: String(ride._id), status: ride.status, paymentStatus: ride.paymentStatus };
  getIo()?.to(rooms.user(ride.riderId)).emit('ride:update', payload); getIo()?.to(rooms.user(captain._id)).emit('ride:update', payload);
  return present(ride, captain);
}

export async function requestPayment(rideId, captain) {
  const ride = await assignedRide(rideId, captain, 'COMPLETED');
  if (ride.paymentMethod !== 'CASH') throw ApiError.conflict('WALLET_ALREADY_PAID', 'This ride used the demo wallet and is already paid');
  ride.paymentStatus = 'REQUESTED'; await ride.save();
  getIo()?.to(rooms.user(ride.riderId)).emit('ride:update', { rideId: String(ride._id), status: ride.status, paymentStatus: ride.paymentStatus });
  return present(ride, captain);
}

export async function confirmCashPayment(rideId, rider) {
  const ride = await Ride.findOneAndUpdate({ _id: rideId, riderId: rider._id, status: 'COMPLETED', paymentStatus: 'REQUESTED' }, { $set: { paymentStatus: 'PAID' } }, { new: true });
  if (!ride) throw ApiError.conflict('PAYMENT_NOT_REQUESTED', 'The captain has not requested cash payment');
  await settleCaptainEarning(ride);
  getIo()?.to(rooms.user(ride.captainId)).emit('ride:update', { rideId: String(ride._id), status: ride.status, paymentStatus: ride.paymentStatus });
  return present(ride, rider);
}

export async function cancelRide(rideId, rider) {
  const ride = await Ride.findOneAndUpdate({ _id: rideId, riderId: rider._id, status: { $in: ['REQUESTED', 'ACCEPTED'] } },
    [{ $set: { status: 'CANCELLED', paymentStatus: { $cond: [{ $eq: ['$paymentMethod', 'WALLET'] }, 'REFUNDED', '$paymentStatus'] } } }], { new: true });
  if (!ride) throw ApiError.conflict('INVALID_RIDE_STATE', 'This ride can no longer be cancelled');
  stopDispatch(ride._id);
  if (ride.paymentMethod === 'WALLET') await refundRideFare(ride);
  if (ride.captainId) await User.updateOne({ _id: ride.captainId, currentRideId: ride._id }, { $set: { currentRideId: null, onlineStatus: 'OFFLINE' } });
  getIo()?.to(rooms.user(ride.riderId)).emit('ride:update', { rideId: String(ride._id), status: ride.status });
  return present(ride, rider);
}
