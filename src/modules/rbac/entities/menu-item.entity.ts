import { Column, Entity, Index } from 'typeorm';
import { BaseEntity } from '@infrastructure/database/base.entity';
import type { PanelContextKey } from '../types/rbac.types';

@Entity('menu_items')
@Index('uq_menu_items_key', ['key'], { unique: true })
@Index('idx_menu_items_panel_order', ['panelKey', 'sortOrder'])
export class MenuItemEntity extends BaseEntity {
  @Column({ name: 'key', type: 'varchar', length: 80 })
  key!: string;

  @Column({ name: 'label', type: 'varchar', length: 100 })
  label!: string;

  @Column({
    name: 'panel_key',
    type: 'varchar',
    length: 40,
    default: 'main_panel',
  })
  panelKey!: PanelContextKey;

  /** Identifier rute logis (dipetakan di frontend ke /admin/..., /workspace/[id]/..., /corvyn-home/...) */
  @Column({ name: 'route', type: 'varchar', length: 180 })
  route!: string;

  @Column({
    name: 'icon',
    type: 'varchar',
    length: 80,
    default: 'tabler-circle',
  })
  icon!: string;

  @Column({ name: 'color', type: 'varchar', length: 32, nullable: true })
  color?: string | null;

  @Column({
    name: 'required_permission',
    type: 'varchar',
    length: 100,
    nullable: true,
  })
  requiredPermission?: string | null;

  @Column({ name: 'sort_order', type: 'int', default: 0 })
  sortOrder!: number;

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive!: boolean;
}