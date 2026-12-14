// @ts-ignore
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
// @ts-ignore
import type { ActivitySeverity } from '../types/activity-log.types';

// @ts-ignore
export class ActivityLogResponseDto {
  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  id!: string;

  @ApiProperty({ example: 'order.created' })
  action!: string;

  @ApiProperty({ example: 'order' })
  entityType!: string;

  @ApiProperty({ example: 'ord_918273' })
  entityId!: string;

  @ApiProperty({ example: 'Order baru masuk dengan kode CRV-261214-A1B2C3' })
  summary!: string;

  @ApiProperty({ enum: ['info', 'warning', 'critical'], example: 'info' })
  severity!: ActivitySeverity;

  @ApiProperty({ example: 'trc_8f9c2b1a4d6e' })
  traceId!: string;

  @ApiPropertyOptional({ example: 'usr_01', nullable: true })
  actorId?: string | null;

  @ApiPropertyOptional({ example: 'OWNER', nullable: true })
  actorRole?: string | null;

  @ApiPropertyOptional({ example: 'Corvyn Owner', nullable: true })
  actorLabel?: string | null;

  @ApiPropertyOptional({
    type: 'object',
    additionalProperties: true,
    nullable: true,
  })
  metadata?: Record<string, unknown> | null;

  @ApiProperty({ example: '2026-12-14T11:23:00.000Z' })
  createdAt!: Date;
}
