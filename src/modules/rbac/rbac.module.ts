import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { NavigationController } from './controllers/navigation.controller';
import { RolesController } from './controllers/roles.controller';
import { MenuItemEntity } from './entities/menu-item.entity';
import { PermissionEntity } from './entities/permission.entity';
import { RoleEntity } from './entities/role.entity';
import { RoleHierarchyPolicy } from './policies/role-hierarchy.policy';
import { MenuItemsRepository } from './repositories/menu-items.repository';
import { PermissionsRepository } from './repositories/permissions.repository';
import { RolesRepository } from './repositories/roles.repository';
import { NavigationService } from './services/navigation.service';
import { RolesService } from './services/roles.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([RoleEntity, PermissionEntity, MenuItemEntity]),
  ],
  controllers: [RolesController, NavigationController],
  providers: [
    RolesRepository,
    PermissionsRepository,
    MenuItemsRepository,
    RoleHierarchyPolicy,
    RolesService,
    NavigationService,
  ],
  exports: [
    RolesRepository,
    PermissionsRepository,
    MenuItemsRepository,
    RoleHierarchyPolicy,
    RolesService,
    NavigationService,
  ],
})
export class RbacModule {}
