import config from '../config/env.js';
import { Captain } from '../models/Captain.js';
import { User } from '../models/User.js';
import { Ride } from '../models/Ride.js';
import { liveStore } from './live.store.js';

const ACTIVE = ['REQUESTED', 'ACCEPTED', 'ARRIVED', 'STARTED'];

async function buildLivePayload() {
  const [captains, rides, onlineCounts] = await Promise.all([
    Captain.find({})
      .select('status approved location lastSeenAt vehicle stats userId')
      .populate('userId', 'name email')
      .lean(),
    Ride.find({ status: { $in: ACTIVE } })
      .select('status pickup drop riderId captainId fare createdAt')
      .populate('riderId', 'name')
      .populate('captainId', 'vehicle userId')
      .lean(),
    User.countDocuments({ role: 'CAPTAIN', isActive: true }),
  ]);

  const positions = new Map(liveStore.getAll().map((p) => [p.captainId, p]));

  return {
    ts: Date.now(),
    captains: captains.map((c) => {
      const live = positions.get(String(c._id));
      return {
        id: String(c._id),
        name: c.userId?.name || 'Captain',
        status: c.status,
        approved: c.approved,
        vehicle: c.vehicle,
        lastSeenAt: c.lastSeenAt,
        stats: c.stats,
        lat: live?.lat ?? c.location?.coordinates?.[1] ?? null,
        lng: live?.lng ?? c.location?.coordinates?.[0] ?? null,
        stale: live ? Date.now() - live.ts > 30000 : true,
      };
    }),
    activeRides: rides.map((r) => ({
      id: String(r._id),
      status: r.status,
      riderName: r.riderId?.name || 'Rider',
      captainId: r.captainId ? String(r.captainId._id) : null,
      farePaise: r.fare?.total || 0,
      pickup: r.pickup?.point?.coordinates,
      drop: r.drop?.point?.coordinates,
      createdAt: r.createdAt,
    })),
    counts: {
      totalCaptains: captains.length,
      onlineCaptains: captains.filter((c) => c.status === 'ONLINE').length,
      onTripCaptains: captains.filter((c) => c.status === 'ON_TRIP').length,
      activeRides: rides.length,
      captainUsers: onlineCounts,
    },
  };
}

/** admin:live batch every ADMIN_LIVE_MS (2 s) - matches ADM-1. */
export function startAdminLiveLoop(io) {
  const timer = setInterval(async () => {
    try {
      if (!io.sockets.adapter.rooms.get('admin')?.size) return;
      const payload = await buildLivePayload();
      io.to('admin').emit('admin:live', payload);
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error('[admin:live]', err.message);
    }
  }, config.ADMIN_LIVE_MS);
  timer.unref?.();
  return timer;
}

export default startAdminLiveLoop;
