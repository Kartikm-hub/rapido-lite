import { AppError } from '../utils/errors.js';

/**
 * OWNER: slice C.
 * OSRM route with a 5 minute cache keyed by rounded coordinates, haversine fallback.
 * getRoute({lat,lng}, {lat,lng}) -> { geometry, distanceM, durationS, source: 'OSRM'|'HAVERSINE' }
 */
export async function getRoute(_pickup, _drop) {
  throw new AppError('NOT_IMPLEMENTED', 'routing.service.getRoute is a scaffold stub (slice C)');
}

/** Forward geocoding for the address search box. OWNER: slice C. */
export async function geocode(_query) {
  throw new AppError('NOT_IMPLEMENTED', 'routing.service.geocode is a scaffold stub (slice C)');
}

export default { getRoute, geocode };
