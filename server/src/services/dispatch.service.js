import { AppError } from '../utils/errors.js';

/**
 * OWNER: slice B. Signatures are fixed by SPEC.md.
 * startDispatch(rideId): radii 2/4/6 km, 15 s server timer, nearest-first.
 * acceptOffer(rideId, captainId): one Mongo transaction, else 409.
 */
export async function startDispatch(_rideId) {
  throw new AppError('NOT_IMPLEMENTED', 'dispatch.service.startDispatch is a scaffold stub (slice B)');
}

export async function acceptOffer(_rideId, _captainId) {
  throw new AppError('NOT_IMPLEMENTED', 'dispatch.service.acceptOffer is a scaffold stub (slice B)');
}

export async function declineOffer(_rideId, _captainId) {
  throw new AppError('NOT_IMPLEMENTED', 'dispatch.service.declineOffer is a scaffold stub (slice B)');
}

export default { startDispatch, acceptOffer, declineOffer };
