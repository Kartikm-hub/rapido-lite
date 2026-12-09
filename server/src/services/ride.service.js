import { AppError } from '../utils/errors.js';

/**
 * OWNER: slice C. Signatures are fixed by SPEC.md.
 * arrived(rideId, captainId), start(rideId, captainId, otp), complete(rideId, captainId),
 * cancel(rideId, userId, reason) - idempotent, legal transitions only.
 * transition(rideId, fromStates[], toState, patch) is the single state-machine helper.
 */
export async function transition(_rideId, _fromStates, _toState, _patch) {
  throw new AppError('NOT_IMPLEMENTED', 'ride.service.transition is a scaffold stub (slice C)');
}
export async function arrived(_rideId, _captainId) {
  throw new AppError('NOT_IMPLEMENTED', 'ride.service.arrived is a scaffold stub (slice C)');
}
export async function start(_rideId, _captainId, _otp) {
  throw new AppError('NOT_IMPLEMENTED', 'ride.service.start is a scaffold stub (slice C)');
}
export async function complete(_rideId, _captainId) {
  throw new AppError('NOT_IMPLEMENTED', 'ride.service.complete is a scaffold stub (slice C)');
}
export async function cancel(_rideId, _userId, _reason) {
  throw new AppError('NOT_IMPLEMENTED', 'ride.service.cancel is a scaffold stub (slice C)');
}

export default { transition, arrived, start, complete, cancel };
