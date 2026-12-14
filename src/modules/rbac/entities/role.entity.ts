import {
  Column,
  Entity,
  Index,
  JoinTable,
  ManyToMany,
  OneToMany,
} from 'typeorm';
import { BaseEntity } from '@infrastructure/database/base.entity';
import type { UserEntity } from '@modules/users/entities/user.entity';
import type { PanelContextKey } from '../types/rbac.types';
import type { PermissionEntity } from './permission.entity';

@Entity('roles')
@Index('uq_roles_code', ['code'], { unique: true })
export class RoleEntity extends BaseEntity {
  @Column({ name: 'code', type: 'varchar', length: 60 })
  code!: string;

  @Column({ name: 'name', type: 'varchar', length: 100 })
  name!: string;

  @Column({ name: 'description', type: 'varchar', length: 255, nullable: true })
  description?: string | null;

  @Column({
    name: 'icon',
    type: 'varchar',
    length: 80,
    default: 'tabler-shield',
  })
  icon!: string;

  @Column({ name: 'color', type: 'varchar', length: 32, default: '#059669' })
  color!: string;

  @Column({
    name: 'panel_key',
    type: 'varchar',
    length: 40,
    default: 'main_panel',
  })
  panelKey!: PanelContextKey;

  /** Identifier rute default logis untuk role ini */
  @Column({
    name: 'default_route',
    type: 'varchar',
    length: 160,
    default: 'admin.overview',
  })
  defaultRoute!: string;

  @Column({ name: 'is_single_account', type: 'boolean', default: false })
  isSingleAccount!: boolean;

  @Column({ name: 'can_manage_roles', type: 'boolean', default: false })
  canManageRoles!: boolean;

  @Column({ name: 'is_system', type: 'boolean', default: false })
  isSystem!: boolean;

  @ManyToMany('PermissionEntity', 'roles', { eager: true })
  @JoinTable({
    name: 'role_permissions',
    joinColumn: { name: 'role_id', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'permission_id', referencedColumnName: 'id' },
  })
  permissions!: PermissionEntity[];

  @OneToMany('UserEntity', 'role')
  users?: UserEntity[];
}