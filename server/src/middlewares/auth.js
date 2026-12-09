import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';

export async function requireAuth(req, _res, next) {
  try {
    const token = req.headers.authorization?.replace(/^Bearer\s+/i, '');
    if (!token) throw ApiError.unauthorized();
    const payload = jwt.verify(token, env.JWT_SECRET);
    const user = await User.findById(payload.sub);
    if (!user) throw ApiError.unauthorized('Account not found');
    req.user = user;
    next();
  } catch (error) {
    next(error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError' ? ApiError.unauthorized('Session expired. Please sign in again.') : error);
  }
}

export const allowRoles = (...roles) => (req, _res, next) => roles.includes(req.user?.role) ? next() : next(ApiError.forbidden());
