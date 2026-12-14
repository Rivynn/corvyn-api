// src/modules/rbac/services/navigation.service.ts
import { Injectable } from '@nestjs/common';
import { ActiveActor } from '@common/contracts/actor.type';
import { MenuItemsRepository } from '../repositories/menu-items.repository';
import { RolesRepository } from '../repositories/roles.repository';
import { PanelContextKey, SYSTEM_ROLE_CODES } from '../types/rbac.types';

@Injectable()
export class NavigationService {
  constructor(
    private readonly rolesRepo: RolesRepository,
    private readonly menuRepo: MenuItemsRepository,
  ) {}

  async getNavigationForActor(
    actor: ActiveActor,
    requestedPanel?: PanelContextKey,
  ) {
    const role = await this.rolesRepo.findByCode(actor.role);
    const isOwner = actor.role === SYSTEM_ROLE_CODES.OWNER;
    const permissionCodes = new Set(
      (role?.permissions ?? []).map((p) => p.code),
    );

    const menus = await this.menuRepo.findActiveByPanel(requestedPanel);
    const allowedMenus = menus.filter((menu) => {
      if (isOwner) {
        return true;
      }
      if (!menu.requiredPermission) {
        return true;
      }
      return permissionCodes.has(menu.requiredPermission);
    });

    return {
      role: role
        ? {
            code: role.code,
            name: role.name,
            icon: role.icon,
            color: role.color,
            panelKey: role.panelKey,
            defaultRoute: role.defaultRoute,
            canManageRoles: role.canManageRoles,
          }
        : {
            code: actor.role,
            name: actor.role,
            icon: 'tabler-user',
            color: '#059669',
            panelKey: 'main_panel',
            defaultRoute: '/dashboard',
            canManageRoles: false,
          },
      activePanel: requestedPanel ?? role?.panelKey ?? 'main_panel',
      permissions: Array.from(permissionCodes),
      menus: allowedMenus,
    };
  }
}
