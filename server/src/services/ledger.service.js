import { AppError } from '../utils/errors.js';

/** OWNER: slice C. completeRidePayment(ride): one transaction, 3 ledger rows, paise only. */
export async function completeRidePayment(_ride) {
  throw new AppError('NOT_IMPLEMENTED', 'ledger.service.completeRidePayment is a scaffold stub (slice C)');
}

export default { completeRidePayment };
