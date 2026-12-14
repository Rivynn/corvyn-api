// src/modules/activity-log/dto/record-activity.dto.ts
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { z } from 'zod';

export const RecordActivitySchema = z.object({
  action: z.string().trim().min(2).max(100),
  entityType: z.string().trim().min(2).max(80),
  entityId: z.string().trim().min(1).max(120),
  summary: z.string().trim().min(2).max(255),
  severity: z.enum(['info', 'warning', 'critical']).default('info'),
  actorId: z.string().trim().max(120).nullable().optional(),
  actorRole: z.string().trim().max(64).nullable().optional(),
  actorLabel: z.string().trim().max(120).nullable().optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

export type RecordActivityInput = z.infer<typeof RecordActivitySchema>;

export class RecordActivityDto {
  @ApiProperty({ example: 'order.created' })
  action!: string;

  @ApiProperty({ example: 'order' })
  entityType!: string;

  @ApiProperty({ example: 'ord_918273' })
  entityId!: string;

  @ApiProperty({ example: 'Order baru masuk dengan kode CRV-261214-A1B2C3' })
  summary!: string;

  @ApiPropertyOptional({
    enum: ['info', 'warning', 'critical'],
    example: 'info',
  })
  severity?: 'info' | 'warning' | 'critical';

  @ApiPropertyOptional({ example: 'usr_01' })
  actorId?: string | null;

  @ApiPropertyOptional({ example: 'OWNER' })
  actorRole?: string | null;

  @ApiPropertyOptional({ example: 'Corvyn Owner' })
  actorLabel?: string | null;

  @ApiPropertyOptional({ type: 'object', additionalProperties: true })
  metadata?: Record<string, unknown>;
}
