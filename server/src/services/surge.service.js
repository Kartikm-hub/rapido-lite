import { AppError } from '../utils/errors.js';

/** OWNER: slice C. getSurge(lat,lng) -> number, per geohash6 cell over last 5 min. */
export async function getSurge(_lat, _lng) {
  throw new AppError('NOT_IMPLEMENTED', 'surge.service.getSurge is a scaffold stub (slice C)');
}

export default { getSurge };
