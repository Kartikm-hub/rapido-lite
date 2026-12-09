import 'dotenv/config';
import { z } from 'zod';

const schema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  CLIENT_URL: z.string().default('http://localhost:5173'),
  MONGO_URI: z.string().default(''),
  JWT_SECRET: z.string().default('change_me'),
  JWT_EXPIRES_IN: z.string().default('365d'),
  OSRM_URL: z.string().url().default('https://router.project-osrm.org'),
  ORS_API_KEY: z.string().default(''),
  NOMINATIM_URL: z.string().url().default('https://nominatim.openstreetmap.org'),
  OFFER_TIMEOUT_MS: z.coerce.number().int().positive().default(15000).transform((ms) => Math.min(ms, 15000)),
  SEARCH_RADII_KM: z.string().default('2,4,6'),
  CAPTAIN_STALE_MS: z.coerce.number().int().positive().default(30000),
  LOCATION_DB_FLUSH_MS: z.coerce.number().int().positive().default(20000),
  SERVICE_CENTER: z.string().default('27.4924,77.6737'),
  SERVICE_RADIUS_KM: z.coerce.number().positive().default(25),
  REDIS_URL: z.string().default(''),
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

const raw = parsed.data;
const [lat, lng] = raw.SERVICE_CENTER.split(',').map(Number);

export const env = {
  ...raw,
  isProd: raw.NODE_ENV === 'production',
  clientOrigins: raw.CLIENT_URL.split(',').map((s) => s.trim()).filter(Boolean),
  searchRadiiKm: raw.SEARCH_RADII_KM.split(',').map(Number).filter((n) => n > 0),
  serviceCenter: { lat, lng },
};

if (env.isProd && env.JWT_SECRET === 'change_me') {
  console.error('JWT_SECRET must be set to a real secret in production.');
  process.exit(1);
}
