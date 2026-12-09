import { ZodError } from 'zod';
import { ApiError } from '../utils/ApiError.js';
import { env } from '../config/env.js';

export const notFoundHandler = (req, _res, next) =>
  next(ApiError.notFound(`Route ${req.method} ${req.originalUrl} not found`));

// eslint-disable-next-line no-unused-vars
export const errorHandler = (err, _req, res, _next) => {
  let { status = 500, code = 'SERVER_ERROR', message = 'Something went wrong', details } = err;

  if (err instanceof ZodError) {
    status = 400; code = 'VALIDATION_ERROR'; message = 'Validation failed';
    details = err.issues.map((i) => ({ path: i.path.join('.'), message: i.message }));
  } else if (err.type === 'entity.parse.failed') {
    status = 400; code = 'VALIDATION_ERROR'; message = 'Malformed JSON body';
  } else if (err.name === 'CastError') {
    status = 400; code = 'VALIDATION_ERROR'; message = 'Invalid identifier';
  } else if (err.code === 11000) {
    status = 409; code = 'DUPLICATE'; message = 'A record with these details already exists';
  } else if (!(err instanceof ApiError)) {
    status = 500; code = 'SERVER_ERROR';
    message = 'Something went wrong';
    if (!env.isProd) console.error(err);
    else console.error(err.message);
  }

  res.status(status).json({ success: false, error: { code, message, ...(details ? { details } : {}) } });
};
