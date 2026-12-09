import { Redis } from 'ioredis';
import { env } from '../config/env.js';
import { haversineKm } from './routing.service.js';

const GEO_KEY = 'captains:geo';
const ROUTE_TTL_S = 600;
const GEOCODE_TTL_S = 24 * 60 * 60;

let client = null;
let connecting = false;

// In-memory fallbacks keep the API fully functional when Redis is not configured or unreachable.
const memCache = new Map(); // key -> { value, expiresAt }
const memGeo = new Map(); // geoKey -> Map(member -> { lat, lng })

const memGet = (key) => {
  const hit = memCache.get(key);
  if (!hit) return null;
  if (hit.expiresAt < Date.now()) { memCache.delete(key); return null; }
  return hit.value;
};
const memSet = (key, value, ttlSeconds) => {
  memCache.set(key, { value, expiresAt: Date.now() + ttlSeconds * 1000 });
  if (memCache.size > 5000) memCache.delete(memCache.keys().next().value);
};
const memGeoSet = (geoKey, member, lat, lng) => {
  if (!memGeo.has(geoKey)) memGeo.set(geoKey, new Map());
  memGeo.get(geoKey).set(member, { lat, lng });
};
const memGeoRemove = (geoKey, member) => memGeo.get(geoKey)?.delete(member);
const memGeoSearch = (geoKey, lat, lng, radiusKm, count) => {
  const members = memGeo.get(geoKey);
  if (!members) return [];
  return [...members.entries()]
    .map(([member, point]) => ({ member, distanceKm: haversineKm(point, { lat, lng }) }))
    .filter((item) => item.distanceKm <= radiusKm)
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .slice(0, count);
};

export const cacheBackend = () => (client?.status === 'ready' ? 'redis' : 'memory');

/** Connects to Redis when REDIS_URL is set. Never throws - caches degrade to in-memory. */
export function connectCache() {
  if (!env.REDIS_URL || connecting) return;
  connecting = true;
  client = new Redis(env.REDIS_URL, {
    lazyConnect: true,
    maxRetriesPerRequest: 2,
    enableOfflineQueue: false,
    connectTimeout: 5000,
    retryStrategy: (times) => (times > 5 ? null : Math.min(times * 500, 3000)),
  });
  client.on('ready', () => console.log('[cache] Redis connected'));
  client.on('error', (error) => console.warn('[cache] Redis error:', error.message));
  client.on('end', () => console.warn('[cache] Redis connection closed - using in-memory fallback'));
  client.connect().catch(() => {});
}

export async function disconnectCache() {
  if (!client) return;
  try { await client.quit(); } catch { /* ignore */ }
  client = null;
  connecting = false;
}

export async function cacheGet(key) {
  if (client?.status === 'ready') {
    try {
      const hit = await client.get(key);
      return hit === null ? null : JSON.parse(hit);
    } catch { return null; }
  }
  return memGet(key) ?? null;
}

export async function cacheSet(key, value, ttlSeconds = ROUTE_TTL_S) {
  const payload = JSON.stringify(value);
  if (client?.status === 'ready') {
    try { await client.set(key, payload, 'EX', ttlSeconds); return; } catch { /* fall through to memory */ }
  }
  memSet(key, value, ttlSeconds);
}

export const routeCacheKey = (from, to) =>
  `route:${from.lat.toFixed(4)},${from.lng.toFixed(4)}:${to.lat.toFixed(4)},${to.lng.toFixed(4)}`;
export const geocodeCacheKey = (query) => `geocode:${query.trim().toLowerCase().replace(/\s+/g, ' ')}`;

export async function geoAdd(member, lat, lng) {
  if (client?.status === 'ready') {
    try { await client.geoadd(GEO_KEY, lng, lat, member); return; } catch { /* fall through to memory */ }
  }
  memGeoSet(GEO_KEY, member, lat, lng);
}

export async function geoRemove(member) {
  if (client?.status === 'ready') {
    try { await client.zrem(GEO_KEY, member); return; } catch { /* fall through to memory */ }
  }
  memGeoRemove(GEO_KEY, member);
}

/** Returns [{ member, distanceKm }] nearest-first, or null when the backend is unavailable. */
export async function geoSearch(lat, lng, radiusKm, count = 100) {
  const radiusM = Math.round(radiusKm * 1000);
  if (client?.status === 'ready') {
    try {
      const rows = await client.georadius(GEO_KEY, lng, lat, radiusM, 'm', 'ASC', 'WITHDIST', 'COUNT', count);
      return rows.map(([member, meters]) => ({ member, distanceKm: meters / 1000 }));
    } catch { return null; }
  }
  return memGeoSearch(GEO_KEY, lat, lng, radiusKm, count);
}
