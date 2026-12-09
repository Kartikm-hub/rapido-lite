import config from '../config/env.js';
import { Captain } from '../models/Captain.js';
import { Ride } from '../models/Ride.js';
import { liveStore } from './live.store.js';
import { AppError } from '../utils/errors.js';
import { emitToRide } from './index.js';

/** OWNER: slice B (scaffold minimum kept here so the app boots and the smoke test works). */
export function registerCaptainHandlers(_io, socket) {
  if (socket.user.role !== 'CAPTAIN' || !socket.captainId) return;

  socket.on('captain:location', async (payload = {}) => {
    const lat = Number(payload.lat);
    const lng = Number(payload.lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
    if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return;
    if (Date.now() - (socket.lastLocationAt || 0) < 1000) return; // rate limit: max 1/s
    socket.lastLocationAt = Date.now();
    liveStore.set(socket.captainId, { lat, lng, heading: payload.heading, ts: Date.now() });

    const now = Date.now();
    if (now - (socket.lastForwardAt || 0) >= 2000) {
      socket.lastForwardAt = now;
      try {
        const captain = await Captain.findById(socket.captainId).select('currentRideId').lean();
        if (captain?.currentRideId) {
          emitToRide(captain.currentRideId, 'ride:location', {
            rideId: String(captain.currentRideId),
            lat,
            lng,
            heading: Number(payload.heading) || 0,
            ts: now,
          });
        }
      } catch {
        /* non fatal */
      }
    }
  });

  socket.on('offer:accept', async ({ rideId } = {}) => {
    try {
      const { acceptOffer } = await import('../services/dispatch.service.js');
      const result = await acceptOffer(rideId, socket.captainId);
      socket.emit('offer:result', { ok: true, data: result });
    } catch (err) {
      socket.emit('offer:result', {
        ok: false,
        error: { code: err.code || 'RIDE_CONFLICT', message: err.message },
      });
    }
  });

  socket.on('offer:decline', async ({ rideId } = {}) => {
    try {
      const { declineOffer } = await import('../services/dispatch.service.js');
      await declineOffer(rideId, socket.captainId);
      socket.emit('offer:result', { ok: true, data: { declined: true } });
    } catch (err) {
      socket.emit('offer:result', { ok: false, error: { code: err.code || 'RIDE_CONFLICT', message: err.message } });
    }
  });

  socket.on('captain:online', async () => {
    await Captain.updateOne({ _id: socket.captainId }, { $set: { status: 'ONLINE', lastSeenAt: new Date() } });
  });

  socket.on('disconnect', () => {
    // live positions are kept until the captain goes OFFLINE via REST; admin map marks stale.
  });

  if (!config.simulatorEnabled) {
    // Simulated captains only: OTP is emitted to the rider and (demo only) the captain socket.
  }
}

export default registerCaptainHandlers;
