import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from '@infrastructure/database/base.entity';
import type { UserEntity } from '@modules/users/entities/user.entity';

export type PasswordChangeReason =
  'register' | 'reset_password' | 'change_password' | 'admin_reset';

@Entity('password_histories')
@Index('idx_pwd_history_user_created', ['userId', 'createdAt'])
export class PasswordHistoryEntity extends BaseEntity {
  @Column({ name: 'user_id', type: 'uuid' })
  userId!: string;

  @ManyToOne('UserEntity', { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user?: UserEntity;

  @Column({ name: 'password_hash', type: 'varchar', length: 255 })
  passwordHash!: string;

  @Column({ name: 'change_reason', type: 'varchar', length: 32 })
  changeReason!: PasswordChangeReason;

  @Column({ name: 'changed_ip', type: 'varchar', length: 64, nullable: true })
  changedIp?: string | null;

  @Column({ name: 'user_agent', type: 'varchar', length: 255, nullable: true })
  userAgent?: string | null;

  @Column({ name: 'trace_id', type: 'varchar', length: 80, nullable: true })
  traceId?: string | null;
}
