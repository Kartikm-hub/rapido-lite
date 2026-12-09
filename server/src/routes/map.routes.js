import { Router } from 'express';
import { z } from 'zod';
import { requireAuth, allowRoles } from '../middlewares/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ok } from '../utils/response.js';
import { geocode, routeBetween } from '../services/routing.service.js';
import { estimateFare } from '../services/fare.service.js';

const router = Router();
const point = z.object({ lat: z.coerce.number().min(-90).max(90), lng: z.coerce.number().min(-180).max(180), address: z.string().min(2).max(300) });
router.use(requireAuth);
router.get('/search', asyncHandler(async (req, res) => ok(res, { results: await geocode(req.query.q) })));
router.post('/estimate', allowRoles('RIDER'), asyncHandler(async (req, res) => {
  const input = z.object({ pickup: point, destination: point }).parse(req.body);
  const route = await routeBetween(input.pickup, input.destination);
  const fare = await estimateFare(route.distanceKm, route.etaMinutes, input.pickup);
  return ok(res, { ...route, ...fare });
}));
export default router;
