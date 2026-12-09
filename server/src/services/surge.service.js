import { Ride } from '../models/Ride.js';
import { User } from '../models/User.js';
import { PlatformSettings } from '../models/PlatformSettings.js';
import { cacheGet, cacheSet } from './cache.service.js';

const alphabet = '0123456789bcdefghjkmnpqrstuvwxyz';

// Geohash-6 gives a stable, compact demand cell without an extra package.
export function geohash(point, precision = 6) {
  let latMin = -90, latMax = 90, lngMin = -180, lngMax = 180;
  let even = true, bits = 0, value = 0, result = '';
  while (result.length < precision) {
    if (even) {
      const mid = (lngMin + lngMax) / 2;
      if (point.lng >= mid) { value = (value << 1) | 1; lngMin = mid; } else { value <<= 1; lngMax = mid; }
    } else {
      const mid = (latMin + latMax) / 2;
      if (point.lat >= mid) { value = (value << 1) | 1; latMin = mid; } else { value <<= 1; latMax = mid; }
    }
    even = !even;
    if (++bits === 5) { result += alphabet[value]; bits = 0; value = 0; }
  }
  return result;
}

export function calculateSurgeMultiplier(requestCount, availableCount, cap = 1.5) {
  const pressure = Math.max(0, requestCount - availableCount);
  return Number(Math.min(cap, 1 + pressure * 0.1).toFixed(2));
}

const SURGE_TTL_S = 30;

export async function getSurgeForCell(point, { excludeRideId } = {}) {
  const cell = geohash(point);
  if (!excludeRideId) {
    const cached = await cacheGet(`surge:${cell}`);
    if (cached) return cached;
  }
  const since = new Date(Date.now() - 5 * 60 * 1000);
  const [demandCount, supplyCount, settings] = await Promise.all([
    Ride.countDocuments({ status: 'REQUESTED', surgeCell: cell, createdAt: { $gte: since }, ...(excludeRideId ? { _id: { $ne: excludeRideId } } : {}) }),
    User.countDocuments({ role: 'CAPTAIN', captainStatus: 'APPROVED', onlineStatus: 'ONLINE', currentRideId: null, 'location.cell': cell, 'location.updatedAt': { $gte: since } }),
    PlatformSettings.findOne({ key: 'default' }).select('surgeCap').lean(),
  ]);
  const result = { cell, multiplier: calculateSurgeMultiplier(demandCount + 1, supplyCount, settings?.surgeCap ?? 1.5), demand: demandCount + 1, supply: supplyCount };
  if (!excludeRideId) await cacheSet(`surge:${cell}`, result, SURGE_TTL_S);
  return result;
}

export const recordDemand = (point) => getSurgeForCell(point);
