import { Column, Entity, Index } from 'typeorm';
import { BaseEntity } from '@infrastructure/database/base.entity';
import * as activityLogTypes from '../types/activity-log.types';

@Entity('activity_logs')
@Index('idx_activity_entity', ['entityType', 'entityId'])
@Index('idx_activity_action', ['action'])
@Index('idx_activity_trace', ['traceId'])
export class ActivityLogEntity extends BaseEntity {
  @Column({ name: 'action', type: 'varchar', length: 100 })
  action!: string;

  @Column({ name: 'entity_type', type: 'varchar', length: 80 })
  entityType!: string;

  @Column({ name: 'entity_id', type: 'varchar', length: 120 })
  entityId!: string;

  @Column({ name: 'summary', type: 'varchar', length: 255 })
  summary!: string;

  @Column({
    name: 'severity',
    type: 'varchar',
    length: 20,
    default: 'info',
  })
  severity!: activityLogTypes.ActivitySeverity;

  @Column({ name: 'trace_id', type: 'varchar', length: 80 })
  traceId!: string;

  @Column({ name: 'actor_id', type: 'varchar', length: 120, nullable: true })
  actorId?: string | null;

  @Column({ name: 'actor_role', type: 'varchar', length: 64, nullable: true })
  actorRole?: string | null;

  @Column({ name: 'actor_label', type: 'varchar', length: 120, nullable: true })
  actorLabel?: string | null;

  @Column({ name: 'metadata', type: 'simple-json', nullable: true })
  metadata?: Record<string, unknown> | null;
}
