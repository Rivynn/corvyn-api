import { z } from 'zod';

export const CmsHighlightSchema = z.object({
  title: z.string().trim().min(1, 'Judul poin wajib diisi').max(140),
  description: z.string().trim().min(1, 'Deskripsi poin wajib diisi').max(400),
  icon: z.string().trim().max(80).optional(),
});

export const UpsertCmsSectionSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(2)
    .max(80)
    .regex(/^[a-z0-9-]+$/, 'Slug hanya boleh huruf kecil, angka, dan tanda hubung'),
  sectionKey: z.string().trim().min(2).max(64).default('custom'),
  title: z.string().trim().min(2, 'Judul section wajib diisi').max(180),
  subtitle: z.string().trim().min(2, 'Subtitle section wajib diisi').max(280),
  description: z
    .string()
    .trim()
    .min(2, 'Deskripsi section wajib diisi')
    .max(4000),
  imageUrl: z.string().trim().max(500).nullable().optional(),
  ctaLabel: z.string().trim().max(80).nullable().optional(),
  ctaUrl: z.string().trim().max(300).nullable().optional(),
  highlights: z.array(CmsHighlightSchema).optional(),
  displayOrder: z.number().int().min(0).default(10),
  isPublished: z.boolean().default(true),
});

export type UpsertCmsSectionInput = z.infer<typeof UpsertCmsSectionSchema>;

export const UpdateCmsSectionSchema = UpsertCmsSectionSchema.partial().omit({
  slug: true,
});

export type UpdateCmsSectionInput = z.infer<typeof UpdateCmsSectionSchema>;