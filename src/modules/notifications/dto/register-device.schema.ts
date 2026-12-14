import { z } from 'zod';

export const RegisterDeviceSchema = z.object({
  fcmToken: z.string().trim().min(10).max(255),
  platform: z.enum(['android', 'web', 'ios']).default('android'),
  deviceName: z.string().trim().max(120).optional(),
});

export type RegisterDeviceInput = z.infer<typeof RegisterDeviceSchema>;

export const DeactivateDeviceSchema = z.object({
  fcmToken: z.string().trim().min(10).max(255),
});

export type DeactivateDeviceInput = z.infer<typeof DeactivateDeviceSchema>;