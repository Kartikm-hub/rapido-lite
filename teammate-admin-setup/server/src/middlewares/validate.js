import { ApiError } from '../utils/ApiError.js';

/** validate({ body, query, params }) with Zod schemas. Parsed values replace the originals. */
export const validate = (schemas) => (req, _res, next) => {
  for (const key of ['params', 'query', 'body']) {
    if (!schemas[key]) continue;
    const result = schemas[key].safeParse(req[key]);
    if (!result.success) {
      const details = result.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message }));
      return next(ApiError.badRequest('Validation failed', details));
    }
    Object.defineProperty(req, key, { value: result.data, writable: true, configurable: true });
  }
  next();
};
