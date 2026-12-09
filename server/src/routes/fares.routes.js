import { Router } from 'express';
import { requireAuth } from '../middlewares/auth.js';
import { ok } from '../utils/respond.js';

// OWNER: slice C - replace with controller + validators per SPEC.
const router = Router();
router.post('/estimate', requireAuth, (req, res) =>
  ok(res, {
    route: null,
    distanceM: 0,
    durationS: 0,
    fare: { base: 0, distance: 0, time: 0, surge: 1, total: 0 },
    surge: 1,
    estimateId: 'stub',
    routingSource: 'HAVERSINE',
    stub: true,
    message: 'fares/estimate not implemented yet (slice C)',
  })
);
export default router;
