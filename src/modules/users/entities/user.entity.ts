import { createId } from '@paralleldrive/cuid2';
import {
  BeforeInsert,
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  OneToOne,
} from 'typeorm';
import { BaseEntity } from '@infrastructure/database/base.entity';
import type { RoleEntity } from '@modules/rbac/entities/role.entity';
import type { PortfolioProjectMemberEntity } from './portfolio-project-member.entity';
import type { UserProfileEntity } from './user-profile.entity';

export type AuthProviderType = 'local' | 'google' | 'hybrid';

@Entity('users')
@Index('uq_users_public_id', ['publicId'], { unique: true })
@Index('uq_users_email', ['email'], { unique: true })
@Index('uq_users_username', ['username'], { unique: true })
@Index('idx_users_google_sub', ['googleSub'])
export class UserEntity extends BaseEntity {
  @Column({ name: 'public_id', type: 'varchar', length: 64 })
  publicId!: string;

  @Column({ name: 'email', type: 'varchar', length: 160 })
  email!: string;

  @Column({ name: 'username', type: 'varchar', length: 50 })
  username!: string;

  @Column({ name: 'full_name', type: 'varchar', length: 140 })
  fullName!: string;

  @Column({ name: 'phone_number', type: 'varchar', length: 30, nullable: true })
  phoneNumber?: string | null;

  @Column({
    name: 'password_hash',
    type: 'varchar',
    length: 255,
    nullable: true,
    select: false,
  })
  passwordHash?: string | null;

  @Column({ name: 'google_sub', type: 'varchar', length: 160, nullable: true })
  googleSub?: string | null;

  @Column({ name: 'avatar_url', type: 'varchar', length: 500, nullable: true })
  avatarUrl?: string | null;

  @Column({
    name: 'avatar_file_id',
    type: 'varchar',
    length: 36,
    nullable: true,
  })
  avatarFileId?: string | null;

  @Column({
    name: 'auth_provider',
    type: 'varchar',
    length: 20,
    default: 'local',
  })
  authProvider!: AuthProviderType;

  @Column({ name: 'owner_label', type: 'varchar', length: 120, nullable: true })
  ownerLabel?: string | null;

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive!: boolean;

  @Column({ name: 'role_id', type: 'uuid' })
  roleId!: string;

  @ManyToOne('RoleEntity', 'users', { eager: true })
  @JoinColumn({ name: 'role_id' })
  role!: RoleEntity;

  @OneToOne('UserProfileEntity', 'user')
  profile?: UserProfileEntity;

  @OneToMany('PortfolioProjectMemberEntity', 'user')
  portfolioMemberships?: PortfolioProjectMemberEntity[];

  @BeforeInsert()
  ensurePublicId(): void {
    if (!this.publicId) {
      this.publicId = `usr_${createId()}`;
    }
  }
}
