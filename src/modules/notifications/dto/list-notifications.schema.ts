import { z } from 'zod';
import { PaginationQuerySchema } from '@common/contracts/pagination.schema';

export const ListNotificationsQuerySchema = PaginationQuerySchema.extend({
  unreadOnly: z
    .enum(['true', 'false'])
    .transform((v) => v === 'true')
    .optional(),
  category: z.string().trim().min(1).max(64).optional(),
  since: z.string().datetime().optional(),
  markDelivered: z
    .enum(['true', 'false'])
    .transform((v) => v === 'true')
    .default(true),
});

export type ListNotificationsQueryInput = z.infer<
  typeof ListNotificationsQuerySchema
>;