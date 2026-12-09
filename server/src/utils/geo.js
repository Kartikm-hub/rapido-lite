import ngeohash from 'ngeohash';

const R = 6371000;
export const toRad = (deg) => (deg * Math.PI) / 180;

/** Haversine distance in metres between two {lat,lng} points. */
export function haversineMeters(a, b) {
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const s =
    Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(s)));
}

/** Straight-line fallback route: haversine x 1.3 at 25 km/h. */
export function approxRoute(pickup, drop) {
  const distanceM = Math.round(haversineMeters(pickup, drop) * 1.3);
  const durationS = Math.round((distanceM / (25000 / 3600)) || 0);
  return { distanceM, durationS };
}

export const geohash6 = (lat, lng) => ngeohash.encode(lat, lng, 6);
export const geohashCenter = (hash) => {
  const { latitude, longitude } = ngeohash.decode(hash);
  return { lat: latitude, lng: longitude };
};

export function isValidLatLng(p) {
  return (
    !!p &&
    Number.isFinite(Number(p.lat)) &&
    Number.isFinite(Number(p.lng)) &&
    Number(p.lat) >= -90 &&
    Number(p.lat) <= 90 &&
    Number(p.lng) >= -180 &&
    Number(p.lng) <= 180
  );
}

export const toPoint = (p) => ({ type: 'Point', coordinates: [Number(p.lng), Number(p.lat)] });
export const fromPoint = (point) =>
  point?.coordinates?.length === 2
    ? { lng: point.coordinates[0], lat: point.coordinates[1] }
    : null;

export const isInsideServiceArea = (p, center, radiusM) => haversineMeters(p, center) <= radiusM;
