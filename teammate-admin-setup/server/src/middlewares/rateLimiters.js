import rateLimit from 'express-rate-limit';

const handler = (_req, res) =>
  res.status(429).json({ success: false, error: { code: 'RATE_LIMITED', message: 'Too many requests, please slow down.' } });

const make = (windowMs, limit) => rateLimit({ windowMs, limit, standardHeaders: true, legacyHeaders: false, handler });

export const apiLimiter = make(60_000, 300);   // general API
export const authLimiter = make(15 * 60_000, 30); // applied to /auth in Phase 2
export const bookingLimiter = make(60_000, 20);   // applied to /rides in a later phase
