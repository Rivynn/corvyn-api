import { HttpStatus, Injectable } from '@nestjs/common';
import { ActiveActor } from '@common/contracts/actor.type';
import { DomainException } from '@common/errors/domain.exception';
import { ERROR_CODES } from '@common/errors/error-codes';
import { RoleEntity } from '../entities/role.entity';
import { PERMISSION_CODES, SYSTEM_ROLE_CODES } from '../types/rbac.types';

@Injectable()
export class RoleHierarchyPolicy {
  assertCanManageRoles(actor: ActiveActor): void {
    const permissions = actor.permissions ?? [];
    const isOwnerCode = actor.role === SYSTEM_ROLE_CODES.OWNER;
    const hasRoleManagePerm =
      permissions.includes(PERMISSION_CODES.ROLE_MANAGE) ||
      permissions.includes(PERMISSION_CODES.PERMISSION_MANAGE);

    if (!isOwnerCode && !hasRoleManagePerm) {
      throw new DomainException({
        code: ERROR_CODES.FORBIDDEN,
        message:
          'Hanya Owner yang berwenang menambah, mengubah, atau menghapus role dan permission',
        statusCode: HttpStatus.FORBIDDEN,
      });
    }
  }

  assertCanMutateRole(actor: ActiveActor, targetRole: RoleEntity): void {
    this.assertCanManageRoles(actor);

    if (
      targetRole.code === SYSTEM_ROLE_CODES.OWNER &&
      actor.role !== SYSTEM_ROLE_CODES.OWNER
    ) {
      throw new DomainException({
        code: ERROR_CODES.FORBIDDEN,
        message: 'Role Owner tidak dapat diubah oleh aktor selain Owner',
        statusCode: HttpStatus.FORBIDDEN,
      });
    }
  }

  assertCanDeleteRole(actor: ActiveActor, targetRole: RoleEntity): void {
    this.assertCanMutateRole(actor, targetRole);

    if (targetRole.isSystem) {
      throw new DomainException({
        code: ERROR_CODES.INVALID_STATE_TRANSITION,
        message: `Role sistem "${targetRole.code}" tidak dapat dihapus`,
        statusCode: HttpStatus.UNPROCESSABLE_ENTITY,
      });
    }
  }
}
