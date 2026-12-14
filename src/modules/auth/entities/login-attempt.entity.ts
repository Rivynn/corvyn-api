import { Column, Entity, Index } from 'typeorm';
import { BaseEntity } from '@infrastructure/database/base.entity';

export type LoginMethodType = 'manual' | 'google';
export type LoginAttemptStatus = 'SUCCESS' | 'FAILED';

@Entity('login_attempts')
@Index('idx_login_attempts_email_created', ['email', 'createdAt'])
@Index('idx_login_attempts_user_created', ['userId', 'createdAt'])
@Index('idx_login_attempts_status_created', ['status', 'createdAt'])
export class LoginAttemptEntity extends BaseEntity {
  @Column({ name: 'user_id', type: 'uuid', nullable: true })
  userId?: string | null;

  @Column({ name: 'email', type: 'varchar', length: 160 })
  email!: string;

  @Column({ name: 'method', type: 'varchar', length: 20 })
  method!: LoginMethodType;

  @Column({ name: 'status', type: 'varchar', length: 20 })
  status!: LoginAttemptStatus;

  @Column({
    name: 'failure_reason',
    type: 'varchar',
    length: 80,
    nullable: true,
  })
  failureReason?: string | null;

  @Column({ name: 'ip_address', type: 'varchar', length: 64, nullable: true })
  ipAddress?: string | null;

  @Column({ name: 'user_agent', type: 'varchar', length: 255, nullable: true })
  userAgent?: string | null;

  @Column({ name: 'client_type', type: 'varchar', length: 32, nullable: true })
  clientType?: string | null;

  @Column({ name: 'trace_id', type: 'varchar', length: 80, nullable: true })
  traceId?: string | null;
}
