import { forbidden } from '../utils/errors.js';

export const requireRole = (...roles) => (req, _res, next) => {
  if (!req.user) return next(forbidden('Authentication required'));
  if (!roles.includes(req.user.role)) return next(forbidden(`Requires role: ${roles.join(' or ')}`));
  return next();
};

export default requireRole;
