import jwt from 'jsonwebtoken';
import config from '../config/env.js';
import { User } from '../models/User.js';
import { unauthorized } from '../utils/errors.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export function signToken(user) {
  return jwt.sign(
    { sub: String(user._id), role: user.role, email: user.email },
    config.jwt.secret,
    { expiresIn: config.jwt.expiresIn }
  );
}

export function verifyToken(token) {
  try {
    return jwt.verify(token, config.jwt.secret);
  } catch {
    throw unauthorized('Invalid or expired token');
  }
}

export const requireAuth = asyncHandler(async (req, _res, next) => {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) throw unauthorized('Missing Bearer token');
  const payload = verifyToken(token);
  const user = await User.findById(payload.sub);
  if (!user || !user.isActive) throw unauthorized('Account not found or disabled');
  req.user = user;
  req.token = token;
  next();
});

/** Attaches req.user when a valid token is present, but never rejects. */
export const optionalAuth = asyncHandler(async (req, _res, next) => {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');
  if (scheme === 'Bearer' && token) {
    try {
      const payload = jwt.verify(token, config.jwt.secret);
      req.user = await User.findById(payload.sub);
    } catch {
      req.user = null;
    }
  }
  next();
});

export default requireAuth;
