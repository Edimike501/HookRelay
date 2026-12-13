import { z } from 'zod';

export const serviceStatusSchema = z.enum(['up', 'down']);
export type ServiceStatus = z.infer<typeof serviceStatusSchema>;

export const healthResponseSchema = z.object({
  status: z.enum(['ok', 'degraded']),
  services: z.object({
    postgres: serviceStatusSchema,
    redis: serviceStatusSchema,
  }),
  timestamp: z.string(),
});

export type HealthResponse = z.infer<typeof healthResponseSchema>;
