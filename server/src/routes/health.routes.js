import { Router } from 'express';
import { dbState } from '../config/db.js';
import { env } from '../config/env.js';
import { ok } from '../utils/response.js';

const router = Router();

router.get('/', (_req, res) => {
  const db = dbState();
  ok(res, {
    status: db === 'connected' || db === 'not_configured' ? 'ok' : 'degraded',
    service: 'rapido-lite-api',
    version: '0.1.0',
    env: env.NODE_ENV,
    uptimeS: Math.round(process.uptime()),
    db,
    serviceCenter: env.serviceCenter,
    time: new Date().toISOString(),
  });
});

export default router;
