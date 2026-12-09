import { z } from 'zod';

export const registerSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().transform((v) => v.toLowerCase()),
  password: z.string().min(6).max(72),
  phone: z.string().trim().regex(/^[0-9+ -]{6,15}$/).optional().or(z.literal('')),
  role: z.enum(['RIDER', 'CAPTAIN']).optional().default('RIDER'),
});

export const loginSchema = z.object({
  email: z.string().trim().email().transform((v) => v.toLowerCase()),
  password: z.string().min(1),
});

export default { registerSchema, loginSchema };
