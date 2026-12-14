import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
} from 'typeorm';
import { BaseEntity } from '@infrastructure/database/base.entity';
import type { PortfolioProjectMemberEntity } from './portfolio-project-member.entity';
import type { UserEntity } from './user.entity';

export type PortfolioMediaType = 'image' | 'video';

export interface PortfolioMediaItem {
  id: string;
  type: PortfolioMediaType;
  url: string;
  thumbnailUrl?: string | null;
  caption?: string | null;
  order: number;
}

@Entity('portfolio_projects')
@Index('uq_portfolio_projects_slug', ['slug'], { unique: true })
@Index('idx_portfolio_projects_owner_id', ['ownerUserId'])
@Index('idx_portfolio_projects_public_featured', [
  'isPublished',
  'isFeatured',
  'displayOrder',
])
export class PortfolioProjectEntity extends BaseEntity {
  @Column({ name: 'owner_user_id', type: 'uuid' })
  ownerUserId!: string;

  @ManyToOne('UserEntity', { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'owner_user_id' })
  owner?: UserEntity;

  @Column({ name: 'title', type: 'varchar', length: 160 })
  title!: string;

  @Column({ name: 'slug', type: 'varchar', length: 180 })
  slug!: string;

  @Column({ name: 'summary', type: 'varchar', length: 300, nullable: true })
  summary?: string | null;

  @Column({ name: 'description', type: 'text', nullable: true })
  description?: string | null;

  @Column({ name: 'category', type: 'varchar', length: 80, nullable: true })
  category?: string | null;

  @Column({
    name: 'cover_image_url',
    type: 'varchar',
    length: 500,
    nullable: true,
  })
  coverImageUrl?: string | null;

  @Column({ name: 'github_url', type: 'varchar', length: 500, nullable: true })
  githubUrl?: string | null;

  @Column({ name: 'demo_url', type: 'varchar', length: 500, nullable: true })
  demoUrl?: string | null;

  @Column({ name: 'tech_stack', type: 'json' })
  techStack!: string[];

  @Column({ name: 'media', type: 'json' })
  media!: PortfolioMediaItem[];

  @Column({ name: 'started_at', type: 'date', nullable: true })
  startedAt?: string | null;

  @Column({ name: 'finished_at', type: 'date', nullable: true })
  finishedAt?: string | null;

  @Column({ name: 'is_team_project', type: 'boolean', default: false })
  isTeamProject!: boolean;

  @Column({ name: 'is_published', type: 'boolean', default: true })
  isPublished!: boolean;

  @Column({ name: 'is_featured', type: 'boolean', default: false })
  isFeatured!: boolean;

  @Column({ name: 'display_order', type: 'int', default: 0 })
  displayOrder!: number;

  @OneToMany('PortfolioProjectMemberEntity', 'project', {
    cascade: ['insert', 'update'],
  })
  members?: PortfolioProjectMemberEntity[];
}
