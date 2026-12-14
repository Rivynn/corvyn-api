import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from '@infrastructure/database/base.entity';
import type { UserEntity } from '@modules/users/entities/user.entity';

@Entity('refresh_tokens')
@Index('idx_refresh_tokens_hash', ['tokenHash'])
@Index('idx_refresh_tokens_user', ['userId'])
export class RefreshTokenEntity extends BaseEntity {
  @Column({ name: 'user_id', type: 'uuid' })
  userId!: string;

  @ManyToOne('UserEntity', { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user?: UserEntity;

  @Column({ name: 'token_hash', type: 'varchar', length: 128 })
  tokenHash!: string;

  @Column({ name: 'expires_at', type: 'datetime' })
  expiresAt!: Date;

  @Column({ name: 'revoked_at', type: 'datetime', nullable: true })
  revokedAt?: Date | null;

  @Column({ name: 'replaced_by_id', type: 'varchar', length: 255, nullable: true })
  replacedById?: string | null;

  @Column({ name: 'client_type', type: 'varchar', length: 32, default: 'web' })
  clientType!: string;

  @Column({ name: 'device_name', type: 'varchar', length: 160, nullable: true })
  deviceName?: string | null;

  @Column({ name: 'user_agent', type: 'varchar', length: 255, nullable: true })
  userAgent?: string | null;

  @Column({ name: 'ip_address', type: 'varchar', length: 64, nullable: true })
  ipAddress?: string | null;

  @Column({ name: 'last_used_at', type: 'datetime', nullable: true })
  lastUsedAt?: Date | null;
}