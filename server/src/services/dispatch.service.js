import { randomUUID } from 'node:crypto';
import { User } from '../models/User.js';
import { Ride } from '../models/Ride.js';
import { env } from '../config/env.js';
import { haversineKm } from './routing.service.js';
import { getIo, rooms } from '../realtime/index.js';
import { refundRideFare } from './ledger.service.js';
import { latestLocation } from './location.service.js';
import { geoSearch } from './cache.service.js';

const offers = new Map();
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const alive = (captain) => { const loc = latestLocation(captain); return loc?.updatedAt && Date.now() - new Date(loc.updatedAt).getTime() < env.CAPTAIN_STALE_MS; };

async function finishWithoutCaptain(rideId) {
  const cashRide = await Ride.findOneAndUpdate({ _id: rideId, status: 'REQUESTED', paymentMethod: 'CASH' }, { $set: { status: 'NO_CAPTAIN' } }, { new: true });
  const walletRide = cashRide || await Ride.findOneAndUpdate({ _id: rideId, status: 'REQUESTED', paymentMethod: 'WALLET' }, { $set: { status: 'NO_CAPTAIN', paymentStatus: 'REFUNDED' } }, { new: true });
  const ride = cashRide || walletRide;
  if (!ride) return;
  if (ride.paymentMethod === 'WALLET') await refundRideFare(ride);
  getIo()?.to(rooms.user(ride.riderId)).emit('ride:update', { rideId: String(ride._id), status: 'NO_CAPTAIN', paymentStatus: ride.paymentStatus });
}

export function pendingOffersForCaptain(captainId) {
  const id = String(captainId);
  return [...offers.values()].filter((state) => !state.accepted && state.candidateIds.has(id) && state.offer)
    .map((state) => ({ ...state.offer, distanceToPickupKm: state.candidateDistances.get(id) }));
}

export async function startDispatch(rideId) {
  const key = String(rideId);
  if (offers.has(key)) return;
  const state = { cycleId: randomUUID(), candidateIds: new Set(), candidateDistances: new Map(), offer: null, accepted: false, cancelled: false, wake: null };
  offers.set(key, state);
  try {
    const ride = await Ride.findById(rideId);
    if (!ride || ride.status !== 'REQUESTED') return;
    const skipped = new Set();
    const baseOffer = { rideId: String(ride._id), pickup: ride.pickup, destination: ride.destination, routeLine: ride.routeLine, distanceKm: ride.distanceKm, etaMinutes: ride.etaMinutes, farePaise: ride.farePaise, expiresInMs: env.OFFER_TIMEOUT_MS };
    const captainFilter = { role: 'CAPTAIN', captainStatus: 'APPROVED', onlineStatus: 'ONLINE', currentRideId: null };
    const toCandidates = (captains, distanceOf) => captains
      .filter((captain) => alive(captain) && !skipped.has(String(captain._id)))
      .map((captain) => ({ captain, distance: distanceOf(captain) }))
      .filter((item) => item.distance <= radiusKm).sort((a, b) => a.distance - b.distance);
    for (const radiusKm of env.searchRadiiKm) {
      // Fast path: Redis GEO returns only captains within the search radius.
      const nearby = await geoSearch(ride.pickup.lat, ride.pickup.lng, radiusKm, 100);
      let candidates;
      if (nearby) {
        const distanceById = new Map(nearby.map((item) => [item.member, item.distanceKm]));
        const captains = await User.find({ ...captainFilter, _id: { $in: [...distanceById.keys()] } }).select('location').lean();
        candidates = toCandidates(captains, (captain) => distanceById.get(String(captain._id)) ?? haversineKm(latestLocation(captain), ride.pickup));
      } else {
        // Fallback: full scan when the geo backend is unavailable.
        const captains = await User.find(captainFilter).select('location').lean();
        candidates = toCandidates(captains, (captain) => haversineKm(latestLocation(captain), ride.pickup));
      }

      for (const { captain, distance } of candidates) {
        if (state.cancelled || state.accepted) return;
        const captainId = String(captain._id);
        skipped.add(captainId);
        state.candidateIds = new Set([captainId]);
        state.candidateDistances = new Map([[captainId, Number(distance.toFixed(1))]]);
        state.offer = { ...baseOffer, distanceToPickupKm: Number(distance.toFixed(1)) };
        getIo()?.to(rooms.user(captain._id)).emit('offer:new', state.offer);
        await Promise.race([new Promise((resolve) => { state.wake = resolve; }), delay(env.OFFER_TIMEOUT_MS)]);
        state.wake = null;
        if (state.cancelled || state.accepted) return;
        getIo()?.to(rooms.user(captain._id)).emit('offer:expired', { rideId: String(ride._id) });
        state.candidateIds.clear();
        state.offer = null;
        const currentRide = await Ride.findById(rideId).select('status');
        if (!currentRide || currentRide.status !== 'REQUESTED') return;
      }
    }
    await finishWithoutCaptain(rideId);
  } catch (error) {
    console.error('[dispatch] failed:', error.message);
    try { await finishWithoutCaptain(rideId); } catch (finishError) { console.error('[dispatch] could not close failed request:', finishError.message); }
  } finally {
    if (offers.get(key)?.cycleId === state.cycleId) offers.delete(key);
  }
}

export async function recoverPendingDispatches() {
  const cutoff = new Date(Date.now() - env.OFFER_TIMEOUT_MS * 3);
  const expired = await Ride.find({ status: 'REQUESTED', createdAt: { $lte: cutoff } }).select('_id').lean();
  for (const ride of expired) await finishWithoutCaptain(ride._id);
  const recoverable = await Ride.find({ status: 'REQUESTED', createdAt: { $gt: cutoff } }).select('_id').lean();
  for (const ride of recoverable) void startDispatch(ride._id);
}

export function stopDispatch(rideId) {
  const state = offers.get(String(rideId));
  if (!state) return;
  state.cancelled = true;
  for (const captainId of state.candidateIds) getIo()?.to(rooms.user(captainId)).emit('offer:expired', { rideId: String(rideId) });
  state.wake?.();
}

export async function acceptOffer(rideId, captainId) {
  const state = offers.get(String(rideId));
  if (!state || !state.candidateIds.has(String(captainId)) || state.accepted || state.cancelled) return null;
  const ride = await Ride.findOneAndUpdate({ _id: rideId, status: 'REQUESTED', captainId: null }, { $set: { captainId, status: 'ACCEPTED' } }, { new: true });
  if (!ride) return null;
  const captain = await User.findOneAndUpdate({ _id: captainId, role: 'CAPTAIN', captainStatus: 'APPROVED', onlineStatus: 'ONLINE', currentRideId: null }, { $set: { onlineStatus: 'ON_TRIP', currentRideId: ride._id } }, { new: true });
  if (!captain) { await Ride.updateOne({ _id: ride._id, status: 'ACCEPTED', captainId }, { $set: { status: 'REQUESTED', captainId: null } }); return null; }
  state.accepted = true; state.wake?.();
  const captainInfo = { id: String(captain._id), name: captain.name, phone: captain.phone, bike: captain.bike };
  const payload = { rideId: String(ride._id), status: ride.status, captain: captainInfo, pickup: ride.pickup, destination: ride.destination, routeLine: ride.routeLine, farePaise: ride.farePaise, distanceKm: ride.distanceKm, etaMinutes: ride.etaMinutes };
  getIo()?.to(rooms.user(ride.riderId)).emit('ride:update', payload); getIo()?.to(rooms.user(captainId)).emit('ride:assigned', payload);
  for (const otherId of state.candidateIds) if (otherId !== String(captainId)) getIo()?.to(rooms.user(otherId)).emit('offer:expired', { rideId: String(ride._id) });
  return payload;
}

export function declineOffer(rideId, captainId) {
  const state = offers.get(String(rideId));
  if (!state || !state.candidateIds.delete(String(captainId)) || state.accepted) return false;
  getIo()?.to(rooms.user(captainId)).emit('offer:expired', { rideId: String(rideId) });
  if (!state.candidateIds.size) state.wake?.();
  return true;
}
