import { z } from 'zod';

export const GenderSchema = z.enum(['male', 'female', 'prefer_not_to_say']);

export const SocialLinksSchema = z.object({
  github: z.string().trim().url().max(300).optional().or(z.literal('')),
  linkedin: z.string().trim().url().max(300).optional().or(z.literal('')),
  website: z.string().trim().url().max(300).optional().or(z.literal('')),
  instagram: z.string().trim().url().max(300).optional().or(z.literal('')),
});

export const UpdateUserProfileSchema = z.object({
  displayName: z.string().trim().min(1).max(120).nullable().optional(),
  birthPlace: z.string().trim().max(120).nullable().optional(),
  birthDate: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Format tanggal lahir harus YYYY-MM-DD')
    .nullable()
    .optional(),
  gender: GenderSchema.nullable().optional(),
  phoneNumber: z.string().trim().max(30).nullable().optional(),
  city: z.string().trim().max(120).nullable().optional(),
  headline: z.string().trim().max(160).nullable().optional(),
  bio: z.string().trim().max(500).nullable().optional(),
  departmentFocus: z.string().trim().max(100).nullable().optional(),
  skills: z.array(z.string().trim().min(1).max(50)).max(30).optional(),
  socialLinks: SocialLinksSchema.optional(),
  timezone: z.string().trim().min(1).max(64).optional(),
  locale: z.string().trim().min(2).max(16).optional(),
});

export type UpdateUserProfileInput = z.infer<typeof UpdateUserProfileSchema>;
