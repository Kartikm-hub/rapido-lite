import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../utils/asyncHandler.js';
import { created, ok } from '../utils/response.js';
import { requireAuth } from '../middlewares/auth.js';
import * as auth from '../services/auth.service.js';

const router = Router();
const registerSchema = z.object({
  name: z.string().trim().min(2).max(80), email: z.string().trim().email(), phone: z.string().trim().min(7).max(20),
  password: z.string().min(8).max(100), role: z.enum(['RIDER', 'CAPTAIN']),
});
router.post('/register', asyncHandler(async (req, res) => created(res, await auth.register(registerSchema.parse(req.body)), 'Account created')));
router.post('/login', asyncHandler(async (req, res) => {
  const body = z.object({ email: z.string().email(), password: z.string().min(1) }).parse(req.body);
  return ok(res, await auth.login(body), 'Signed in');
}));
router.get('/me', requireAuth, (req, res) => ok(res, { user: auth.me(req.user) }));
export default router;
