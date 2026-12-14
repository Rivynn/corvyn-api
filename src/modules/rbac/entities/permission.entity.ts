// src/modules/rbac/entities/permission.entity.ts
import { Column, Entity, Index, ManyToMany } from 'typeorm';
import { BaseEntity } from '@infrastructure/database/base.entity';
import type { RoleEntity } from './role.entity';

@Entity('permissions')
@Index('uq_permissions_code', ['code'], { unique: true })
export class PermissionEntity extends BaseEntity {
  @Column({ name: 'code', type: 'varchar', length: 100 })
  code!: string;

  @Column({ name: 'module', type: 'varchar', length: 60 })
  module!: string;

  @Column({ name: 'description', type: 'varchar', length: 255 })
  description!: string;

  @ManyToMany('RoleEntity', 'permissions')
  roles?: RoleEntity[];
}
