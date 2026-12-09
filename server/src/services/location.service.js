import { User } from '../models/User.js';
import { Ride } from '../models/Ride.js';
import { env } from '../config/env.js';
import { getIo, rooms } from '../realtime/index.js';
import { geoAdd, geoRemove } from './cache.service.js';
import { geohash } from './surge.service.js';

const live = new Map();
export function latestLocation(captain) { return live.get(String(captain._id))?.location || captain.location; }
export { geoRemove as removeCaptainFromGeo };

export async function publishCaptainLocation(captainId, lat, lng) {
  const captain = await User.findOne({ _id: captainId, role: 'CAPTAIN', onlineStatus: { $in: ['ONLINE', 'ON_TRIP'] } }).lean();
  if (!captain) return null;
  const id = String(captain._id); const now = new Date(); let cached = live.get(id);
  if (cached && new Date(cached.location.updatedAt) < new Date(captain.location?.updatedAt || 0)) cached = { location: captain.location, persistedAt: new Date(captain.location.updatedAt).getTime() };
  const location = { lat, lng, updatedAt: now, cell: geohash({ lat, lng }) };
  const flushAt = !cached || now.getTime() - cached.persistedAt >= env.LOCATION_DB_FLUSH_MS;
  live.set(id, { location, persistedAt: flushAt ? now.getTime() : cached.persistedAt });
  void geoAdd(id, lat, lng);
  if (flushAt) await User.updateOne({ _id: captain._id, onlineStatus: { $in: ['ONLINE', 'ON_TRIP'] } }, { $set: { location } });
  const io = getIo(); const ride = captain.currentRideId ? await Ride.findById(captain.currentRideId).select('status riderId').lean() : null;
  if (ride?.status && ['ACCEPTED', 'ARRIVED', 'STARTED'].includes(ride.status)) io?.to(rooms.user(ride.riderId)).emit('ride:location', { rideId: String(ride._id), location });
  io?.to(rooms.admin).emit('admin:location', { captainId: id, id, name: captain.name, status: captain.onlineStatus, location });
  return { captain, location };
}
