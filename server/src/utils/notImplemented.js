import { ApiError } from './ApiError.js';

/** Placeholder for service functions scheduled for a later phase. Fails loudly instead of faking behaviour. */
export const notImplemented = (name, phase) => () => {
  throw new ApiError(501, 'NOT_IMPLEMENTED', `${name} is scheduled for ${phase}`);
};
