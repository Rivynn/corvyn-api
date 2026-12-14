import { z } from 'zod';
import { PaginationQuerySchema } from '@common/contracts/pagination.schema';

export const PortfolioMediaItemSchema = z.object({
  id: z.string().trim().min(1).max(100),
  type: z.enum(['image', 'video']),
  url: z.string().trim().url().max(600),
  thumbnailUrl: z.string().trim().url().max(600).nullable().optional(),
  caption: z.string().trim().max(240).nullable().optional(),
  order: z.coerce.number().int().min(0).default(0),
});

export const PortfolioMemberInputSchema = z.object({
  userId: z.string().uuid(),
  roleInProject: z.string().trim().min(1).max(100).default('Contributor'),
  contributionNote: z.string().trim().max(255).nullable().optional(),
  displayOrder: z.coerce.number().int().min(0).default(0),
});

export const CreatePortfolioProjectSchema = z.object({
  title: z.string().trim().min(2).max(160),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(180)
    .regex(
      /^[a-z0-9-]+$/,
      'Slug hanya boleh huruf kecil, angka, dan tanda hubung (-)',
    )
    .optional(),
  summary: z.string().trim().max(300).nullable().optional(),
  description: z.string().trim().max(10000).nullable().optional(),
  category: z.string().trim().max(80).nullable().optional(),
  coverImageUrl: z
    .string()
    .trim()
    .url()
    .max(500)
    .nullable()
    .optional()
    .or(z.literal('')),
  githubUrl: z
    .string()
    .trim()
    .url()
    .max(500)
    .nullable()
    .optional()
    .or(z.literal('')),
  demoUrl: z
    .string()
    .trim()
    .url()
    .max(500)
    .nullable()
    .optional()
    .or(z.literal('')),
  techStack: z.array(z.string().trim().min(1).max(60)).max(30).default([]),
  media: z.array(PortfolioMediaItemSchema).max(30).default([]),
  startedAt: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable()
    .optional(),
  finishedAt: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable()
    .optional(),
  isTeamProject: z.boolean().optional().default(false),
  isPublished: z.boolean().optional().default(true),
  isFeatured: z.boolean().optional().default(false),
  displayOrder: z.coerce.number().int().min(0).default(0),
  members: z.array(PortfolioMemberInputSchema).max(25).optional(),
});

export type CreatePortfolioProjectInput = z.infer<
  typeof CreatePortfolioProjectSchema
>;

export const UpdatePortfolioProjectSchema =
  CreatePortfolioProjectSchema.partial();

export type UpdatePortfolioProjectInput = z.infer<
  typeof UpdatePortfolioProjectSchema
>;

export const SyncPortfolioMembersSchema = z.object({
  members: z.array(PortfolioMemberInputSchema).min(1).max(25),
});

export type SyncPortfolioMembersInput = z.infer<
  typeof SyncPortfolioMembersSchema
>;

export const ListPortfolioQuerySchema = PaginationQuerySchema.extend({
  category: z.string().trim().max(80).optional(),
  isTeamProject: z
    .enum(['true', 'false'])
    .transform((val) => val === 'true')
    .optional(),
  isFeatured: z
    .enum(['true', 'false'])
    .transform((val) => val === 'true')
    .optional(),
  userId: z.string().uuid().optional(),
});

export type ListPortfolioQueryInput = z.infer<typeof ListPortfolioQuerySchema>;
