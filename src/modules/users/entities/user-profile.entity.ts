import { Column, Entity, Index, JoinColumn, OneToOne } from 'typeorm';
import { BaseEntity } from '@infrastructure/database/base.entity';
import type { UserEntity } from './user.entity';

export type GenderType = 'male' | 'female' | 'prefer_not_to_say';

export interface UserSocialLinks {
  github?: string;
  linkedin?: string;
  website?: string;
  instagram?: string;
}

@Entity('user_profiles')
@Index('uq_user_profiles_user_id', ['userId'], { unique: true })
export class UserProfileEntity extends BaseEntity {
  @Column({ name: 'user_id', type: 'uuid' })
  userId!: string;

  @OneToOne('UserEntity', 'profile', { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user?: UserEntity;

  @Column({
    name: 'display_name',
    type: 'varchar',
    length: 120,
    nullable: true,
  })
  displayName?: string | null;

  @Column({ name: 'birth_place', type: 'varchar', length: 120, nullable: true })
  birthPlace?: string | null;

  @Column({ name: 'birth_date', type: 'date', nullable: true })
  birthDate?: string | null;

  @Column({ name: 'gender', type: 'varchar', length: 24, nullable: true })
  gender?: GenderType | null;

  @Column({ name: 'phone_number', type: 'varchar', length: 30, nullable: true })
  phoneNumber?: string | null;

  @Column({ name: 'city', type: 'varchar', length: 120, nullable: true })
  city?: string | null;

  @Column({ name: 'headline', type: 'varchar', length: 160, nullable: true })
  headline?: string | null;

  @Column({ name: 'bio', type: 'varchar', length: 500, nullable: true })
  bio?: string | null;

  @Column({
    name: 'department_focus',
    type: 'varchar',
    length: 100,
    nullable: true,
  })
  departmentFocus?: string | null;

  @Column({ name: 'skills', type: 'json' })
  skills!: string[];

  @Column({ name: 'social_links', type: 'json' })
  socialLinks!: UserSocialLinks;

  @Column({
    name: 'timezone',
    type: 'varchar',
    length: 64,
    default: 'Asia/Makassar',
  })
  timezone!: string;

  @Column({ name: 'locale', type: 'varchar', length: 16, default: 'id' })
  locale!: string;
}
