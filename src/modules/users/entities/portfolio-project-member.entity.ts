import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from '@infrastructure/database/base.entity';
import type { PortfolioProjectEntity } from './portfolio-project.entity';
import type { UserEntity } from './user.entity';

@Entity('portfolio_project_members')
@Index('uq_portfolio_project_member', ['projectId', 'userId'], { unique: true })
@Index('idx_portfolio_project_members_user_id', ['userId'])
export class PortfolioProjectMemberEntity extends BaseEntity {
  @Column({ name: 'project_id', type: 'uuid' })
  projectId!: string;

  @ManyToOne('PortfolioProjectEntity', 'members', { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'project_id' })
  project?: PortfolioProjectEntity;

  @Column({ name: 'user_id', type: 'uuid' })
  userId!: string;

  @ManyToOne('UserEntity', { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user?: UserEntity;

  @Column({
    name: 'role_in_project',
    type: 'varchar',
    length: 100,
    default: 'Contributor',
  })
  roleInProject!: string;

  @Column({
    name: 'contribution_note',
    type: 'varchar',
    length: 255,
    nullable: true,
  })
  contributionNote?: string | null;

  @Column({ name: 'display_order', type: 'int', default: 0 })
  displayOrder!: number;
}
