export const ERROR_STATUS = {
  VALIDATION_ERROR: 400,
  INVALID_OTP: 400,
  OUT_OF_SERVICE_AREA: 400,
  UNAUTHENTICATED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  OFFER_EXPIRED: 409,
  CAPTAIN_BUSY: 409,
  RIDE_CONFLICT: 409,
  ESTIMATE_EXPIRED: 409,
  OTP_LOCKED: 409,
  RATE_LIMITED: 429,
  NOT_IMPLEMENTED: 501,
  INTERNAL: 500,
};

export class AppError extends Error {
  constructor(code = 'INTERNAL', message = 'Internal server error', details) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.status = ERROR_STATUS[code] || 500;
    this.details = details;
    this.expose = true;
  }
}

export const notFound = (message = 'Resource not found') => new AppError('NOT_FOUND', message);
export const forbidden = (message = 'You are not allowed to do that') => new AppError('FORBIDDEN', message);
export const unauthorized = (message = 'Authentication required') => new AppError('UNAUTHENTICATED', message);
export const badRequest = (message = 'Invalid request', details) =>
  new AppError('VALIDATION_ERROR', message, details);
export const conflict = (code = 'RIDE_CONFLICT', message = 'Conflict') => new AppError(code, message);

export default { AppError, ERROR_STATUS };
