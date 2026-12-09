import rateLimit from 'express-rate-limit';

const handler = (_req, res) =>
  res.status(429).json({ success: false, error: { code: 'RATE_LIMITED', message: 'Too many requests, please slow down.' } });

const make = (windowMs, limit) => rateLimit({ windowMs, limit, standardHeaders: true, legacyHeaders: false, handler });

// The demo fleet of 25 simulated captains pushes a location update every 5 s (300 requests/min
// on its own), so the general API budget has to leave room for the dashboards on top of that.
export const apiLimiter = make(60_000, 1500);   // general API
export const authLimiter = make(15 * 60_000, 100); // applied to /auth; the simulator signs in 25 captains
export const bookingLimiter = make(60_000, 20);   // applied to /rides in a later phase
