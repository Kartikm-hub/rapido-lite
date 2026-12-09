import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import { cacheGet, cacheSet, routeCacheKey, geocodeCacheKey } from './cache.service.js';

export const haversineKm = (a, b) => {
  const radians = (n) => n * Math.PI / 180;
  const dLat = radians(b.lat - a.lat); const dLng = radians(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(radians(a.lat)) * Math.cos(radians(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
};

export async function routeBetween(from, to) {
  for (const point of [from, to]) if (!Number.isFinite(point?.lat) || !Number.isFinite(point?.lng) || Math.abs(point.lat) > 90 || Math.abs(point.lng) > 180) throw ApiError.badRequest('Valid pickup and destination coordinates are required');
  const key = routeCacheKey(from, to);
  const cached = await cacheGet(key);
  if (cached) return { ...cached, cached: true };
  try {
    const response = await fetch(`${env.OSRM_URL}/route/v1/driving/${from.lng},${from.lat};${to.lng},${to.lat}?overview=full&geometries=geojson`, { signal: AbortSignal.timeout(5000), headers: { 'User-Agent': 'RapidoLiteAcademic/1.0' } });
    if (response.ok) { const leg = (await response.json()).routes?.[0]; if (leg) { const route = { distanceKm: leg.distance / 1000, etaMinutes: Math.max(1, Math.ceil(leg.duration / 60)), source: 'OSRM', routeLine: (leg.geometry?.coordinates || []).map(([lng,lat]) => [lat,lng]) }; await cacheSet(key, route); return route; } }
  } catch { /* Use an approximate fallback when routing is unavailable. */ }
  const distanceKm = haversineKm(from, to) * 1.35;
  return { distanceKm, etaMinutes: Math.max(1, Math.ceil(distanceKm / 20 * 60)), source: 'ESTIMATE', routeLine: [[from.lat, from.lng], [to.lat, to.lng]] };
}

export async function geocode(query) {
  const text = String(query || '').trim();
  if (text.length < 3) throw ApiError.badRequest('Enter at least 3 characters to search');
  const key = geocodeCacheKey(text);
  const cached = await cacheGet(key);
  if (cached) return cached;
  const response = await fetch(`${env.NOMINATIM_URL}/search?format=jsonv2&limit=5&q=${encodeURIComponent(text)}`, { signal: AbortSignal.timeout(7000), headers: { 'User-Agent': 'RapidoLiteAcademic/1.0 (student demo)' } });
  if (!response.ok) throw new Error('Geocoding is temporarily unavailable');
  const results = (await response.json()).map((row) => ({ lat: Number(row.lat), lng: Number(row.lon), address: row.display_name }));
  await cacheSet(key, results, 24 * 60 * 60);
  return results;
}
