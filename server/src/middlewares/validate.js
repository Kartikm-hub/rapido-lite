import { badRequest } from '../utils/errors.js';

/** Validates and replaces req.body / req.query / req.params with parsed zod output. */
export const validate = (schemas) => (req, _res, next) => {
  try {
    for (const key of ['body', 'query', 'params']) {
      if (schemas[key]) req[key] = schemas[key].parse(req[key] ?? {});
    }
    next();
  } catch (err) {
    if (err?.issues) {
      const details = err.issues.map((i) => ({ path: i.path.join('.'), message: i.message }));
      return next(badRequest('Validation failed', details));
    }
    return next(err);
  }
};

export default validate;
