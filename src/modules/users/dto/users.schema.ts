import { z } from 'zod';

export const CreateUserSchema = z.object({
  email: z
    .string()
    .trim()
    .email('Format email tidak valid')
    .max(160, 'Email maksimal 160 karakter'),
  fullName: z
    .string()
    .trim()
    .min(2, 'Nama lengkap minimal 2 karakter')
    .max(140, 'Nama lengkap maksimal 140 karakter'),
  password: z
    .string()
    .min(8, 'Password minimal 8 karakter')
    .max(128, 'Password maksimal 128 karakter')
    .optional(),
  roleCode: z
    .string()
    .trim()
    .min(2, 'Role code minimal 2 karakter')
    .max(60, 'Role code maksimal 60 karakter'),
  ownerLabel: z
    .string()
    .trim()
    .max(120, 'Label owner maksimal 120 karakter')
    .nullable()
    .optional(),
  isActive: z.boolean().optional().default(true),
});

export type CreateUserInput = z.infer<typeof CreateUserSchema>;

export const UpdateUserSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, 'Nama lengkap minimal 2 karakter')
    .max(140, 'Nama lengkap maksimal 140 karakter')
    .optional(),
  roleCode: z
    .string()
    .trim()
    .min(2, 'Role code minimal 2 karakter')
    .max(60, 'Role code maksimal 60 karakter')
    .optional(),
  ownerLabel: z
    .string()
    .trim()
    .max(120, 'Label owner maksimal 120 karakter')
    .nullable()
    .optional(),
  isActive: z.boolean().optional(),
});

export type UpdateUserInput = z.infer<typeof UpdateUserSchema>;
