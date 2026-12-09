import { AppError } from '../utils/errors.js';

/**
 * OWNER: slice C. Signatures are fixed by SPEC.md.
 * estimate({pickup,drop,riderId,paymentMethod}) -> {route,distanceM,durationS,fare,surge,estimateId,routingSource}
 * finalize(ride, actualM, actualS) -> fare
 */
export async function estimate(_input) {
  throw new AppError('NOT_IMPLEMENTED', 'fare.service.estimate is a scaffold stub (slice C)');
}

export async function finalize(_ride, _actualM, _actualS) {
  throw new AppError('NOT_IMPLEMENTED', 'fare.service.finalize is a scaffold stub (slice C)');
}

export default { estimate, finalize };
