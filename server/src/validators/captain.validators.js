import { z } from 'zod';

export const latLng = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
});

export const onboardSchema = z.object({
  vehicle: z.object({
    number: z.string().trim().min(3).max(20),
    model: z.string().trim().min(1).max(60),
    colour: z.string().trim().min(1).max(30),
  }),
  docs: z.array(z.string().max(500)).max(5).optional().default([]),
});

export const statusSchema = z.object({ status: z.enum(['ONLINE', 'OFFLINE']) });

export const nearbyQuerySchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
  radiusM: z.coerce.number().min(500).max(20000).optional().default(6000),
});

export default { onboardSchema, statusSchema, nearbyQuerySchema, latLng };
