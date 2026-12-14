// src/modules/activity-log/dto/query-activity-log.dto.ts
import { z } from 'zod';
import { PaginationQuerySchema } from '@common/contracts/pagination.schema';

export const QueryActivityLogSchema = PaginationQuerySchema.extend({
  entityType: z.string().trim().min(1).max(80).optional(),
  entityId: z.string().trim().min(1).max(120).optional(),
  action: z.string().trim().min(1).max(100).optional(),
  severity: z.enum(['info', 'warning', 'critical']).optional(),
});

export type QueryActivityLogInput = z.infer<typeof QueryActivityLogSchema>;
