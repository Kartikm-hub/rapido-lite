import { haversineMeters } from '../utils/geo.js';

/**
 * In-memory live captain positions. This is the ONLY place GPS pings are written on every
 * event; Mongo is flushed by the GPS flush job (every GPS_FLUSH_MS), never per ping.
 * OWNER: slice B.
 */
const positions = new Map();

export const liveStore = {
  set(captainId, { lat, lng, heading = 0, ts = Date.now() } = {}) {
    const key = String(captainId);
    const prev = positions.get(key);
    positions.set(key, {
      lat: Number(lat),
      lng: Number(lng),
      heading: Number(heading) || 0,
      ts: Number(ts) || Date.now(),
      prevLat: prev?.lat ?? Number(lat),
      prevLng: prev?.lng ?? Number(lng),
    });
  },
  get(captainId) {
    return positions.get(String(captainId)) || null;
  },
  has(captainId) {
    return positions.has(String(captainId));
  },
  remove(captainId) {
    positions.delete(String(captainId));
  },
  getAll() {
    return Array.from(positions.entries()).map(([captainId, p]) => ({ captainId, ...p }));
  },
  size() {
    return positions.size;
  },
  getNear(lat, lng, radiusM) {
    const center = { lat: Number(lat), lng: Number(lng) };
    return this.getAll()
      .map((p) => ({ ...p, distanceM: haversineMeters(center, { lat: p.lat, lng: p.lng }) }))
      .filter((p) => p.distanceM <= radiusM)
      .sort((a, b) => a.distanceM - b.distanceM);
  },
  stale(cutoffMs = 30000) {
    return this.getAll().filter((p) => Date.now() - p.ts > cutoffMs);
  },
  clear() {
    positions.clear();
  },
};

export default liveStore;
