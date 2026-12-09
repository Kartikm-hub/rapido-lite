import mongoose from 'mongoose';
import { AppError, ERROR_STATUS } from '../utils/errors.js';
import config from '../config/env.js';

export function notFoundHandler(req, _res, next) {
  next(new AppError('NOT_FOUND', `Route not found: ${req.method} ${req.originalUrl}`));
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, _next) {
  let code = 'INTERNAL';
  let status = 500;
  let message = 'Internal server error';
  let details = err?.details;

  if (err instanceof AppError) {
    code = err.code;
    status = err.status;
    message = err.message;
  } else if (err?.code === 11000) {
    code = 'VALIDATION_ERROR';
    status = 400;
    message = 'Duplicate value';
    details = err.keyValue;
  } else if (err instanceof mongoose.Error.ValidationError) {
    code = 'VALIDATION_ERROR';
    status = 400;
    message = 'Validation failed';
    details = Object.values(err.errors).map((e) => ({ path: e.path, message: e.message }));
  } else if (err instanceof mongoose.Error.CastError) {
    code = 'VALIDATION_ERROR';
    status = 400;
    message = `Invalid value for ${err.path}`;
  } else if (err?.issues) {
    code = 'VALIDATION_ERROR';
    status = 400;
    message = 'Validation failed';
    details = err.issues.map((i) => ({ path: (i.path || []).join('.'), message: i.message }));
  } else if (err?.type === 'entity.too.large') {
    code = 'VALIDATION_ERROR';
    status = 413;
    message = 'Request body too large';
  } else if (err?.status && err.status < 500) {
    status = err.status;
    message = err.message;
    code = status === 429 ? 'RATE_LIMITED' : 'VALIDATION_ERROR';
  }

  if (status >= 500) {
    // eslint-disable-next-line no-console
    console.error(`[error] ${req.method} ${req.originalUrl}`, err);
  }
  if (ERROR_STATUS[code] && !status) status = ERROR_STATUS[code];

  res.status(status).json({
    success: false,
    error: {
      code,
      message,
      ...(details ? { details } : {}),
      ...(config.isProd || status !== 500 ? {} : { stack: err.stack }),
    },
  });
}

export default errorHandler;
