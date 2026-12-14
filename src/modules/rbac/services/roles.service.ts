import { HttpStatus, Injectable } from '@nestjs/common';
import { ActiveActor } from '@common/contracts/actor.type';
import { DomainException } from '@common/errors/domain.exception';
import { ERROR_CODES } from '@common/errors/error-codes';
import { RoleEntity } from '../entities/role.entity';
import { RoleHierarchyPolicy } from '../policies/role-hierarchy.policy';
import { PermissionsRepository } from '../repositories/permissions.repository';
import { RolesRepository } from '../repositories/roles.repository';
import { PanelContextKey } from '../types/rbac.types';

export interface UpsertRoleInput {
  code: string;
  name: string;
  description?: string | null;
  icon: string;
  color: string;
  panelKey: PanelContextKey;
  defaultRoute: string;
  permissionCodes: string[];
}

@Injectable()
export class RolesService {
  constructor(
    private readonly rolesRepo: RolesRepository,
    private readonly permissionsRepo: PermissionsRepository,
    private readonly hierarchyPolicy: RoleHierarchyPolicy,
  ) {}

  async listRoles(): Promise<RoleEntity[]> {
    return this.rolesRepo.findAllOrdered();
  }

  async getRoleById(roleId: string): Promise<RoleEntity> {
    return this.rolesRepo.findByIdOrThrow(roleId);
  }

  async listPermissions() {
    return this.permissionsRepo.findAllOrdered();
  }

  async createRole(
    actor: ActiveActor,
    input: UpsertRoleInput,
  ): Promise<RoleEntity> {
    this.hierarchyPolicy.assertCanManageRoles(actor);

    const normalizedCode = input.code.toLowerCase().trim();
    const existing = await this.rolesRepo.findByCode(normalizedCode);
    if (existing) {
      throw DomainException.conflict(
        `Role dengan kode "${normalizedCode}" sudah ada`,
      );
    }

    const permissions = await this.permissionsRepo.findByCodes(
      input.permissionCodes,
    );

    return this.rolesRepo.createAndSave({
      code: normalizedCode,
      name: input.name.trim(),
      description: input.description ?? null,
      icon: input.icon.trim(),
      color: input.color.trim(),
      panelKey: input.panelKey,
      defaultRoute: input.defaultRoute.trim(),
      isSingleAccount: false,
      canManageRoles: false,
      isSystem: false,
      permissions,
    });
  }

  async updateRole(
    actor: ActiveActor,
    roleId: string,
    input: Partial<UpsertRoleInput>,
  ): Promise<RoleEntity> {
    const role = await this.rolesRepo.findByIdOrThrow(roleId);
    this.hierarchyPolicy.assertCanMutateRole(actor, role);

    if (input.name !== undefined) {
      role.name = input.name.trim();
    }
    if (input.description !== undefined) {
      role.description = input.description;
    }
    if (input.icon !== undefined) {
      role.icon = input.icon.trim();
    }
    if (input.color !== undefined) {
      role.color = input.color.trim();
    }
    if (input.panelKey !== undefined) {
      role.panelKey = input.panelKey;
    }
    if (input.defaultRoute !== undefined) {
      role.defaultRoute = input.defaultRoute.trim();
    }
    if (input.permissionCodes !== undefined) {
      role.permissions = await this.permissionsRepo.findByCodes(
        input.permissionCodes,
      );
    }

    return this.rolesRepo.createAndSave(role);
  }

  async deleteRole(
    actor: ActiveActor,
    roleId: string,
  ): Promise<{ deleted: true }> {
    const role = await this.rolesRepo.findByIdOrThrow(roleId);
    this.hierarchyPolicy.assertCanDeleteRole(actor, role);

    if (role.isSingleAccount) {
      throw new DomainException({
        code: ERROR_CODES.INVALID_STATE_TRANSITION,
        message: 'Role akun tunggal tidak dapat dihapus',
        statusCode: HttpStatus.UNPROCESSABLE_ENTITY,
      });
    }

    await this.rolesRepo.softDeleteById(roleId);
    return { deleted: true };
  }
}
