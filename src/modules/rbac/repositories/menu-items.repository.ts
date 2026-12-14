// src/modules/rbac/repositories/menu-items.repository.ts
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BaseTypeormRepository } from '@infrastructure/database/base.repository';
import { MenuItemEntity } from '../entities/menu-item.entity';
import { PanelContextKey } from '../types/rbac.types';

@Injectable()
export class MenuItemsRepository extends BaseTypeormRepository<MenuItemEntity> {
  constructor(
    @InjectRepository(MenuItemEntity)
    repo: Repository<MenuItemEntity>,
  ) {
    super(repo, 'MenuItem');
  }

  async findActiveByPanel(
    panelKey?: PanelContextKey,
  ): Promise<MenuItemEntity[]> {
    return this.repository.find({
      where: panelKey ? { isActive: true, panelKey } : { isActive: true },
      order: { panelKey: 'ASC', sortOrder: 'ASC' },
    });
  }
}
