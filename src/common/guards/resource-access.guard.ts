import {
  CanActivate,
  ExecutionContext,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ActiveActor } from '@common/contracts/actor.type';
import { IS_PUBLIC_KEY } from '@common/decorators/public.decorator';
import {
  REQUIRED_RESOURCE_ACCESS_KEY,
  ResourceAccessRequirement,
} from '@common/decorators/require-resource-access.decorator';
import { DomainException } from '@common/errors/domain.exception';
import { ERROR_CODES } from '@common/errors/error-codes';

@Injectable()
export class ResourceAccessGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) {
      return true;
    }

    const reqMeta = this.reflector.getAllAndOverride<ResourceAccessRequirement>(
      REQUIRED_RESOURCE_ACCESS_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!reqMeta) {
      return true;
    }

    const request = context.switchToHttp().getRequest<{ user?: ActiveActor }>();
    const actor = request.user;

    if (!actor) {
      throw new DomainException({
        code: ERROR_CODES.UNAUTHORIZED,
        message: 'Autentikasi diperlukan',
        statusCode: HttpStatus.UNAUTHORIZED,
      });
    }

    if (actor.role === 'owner') {
      return true;
    }

    const perms = new Set<string>(actor.permissions ?? []);
    const { resource, action } = reqMeta;

    if (resource === 'cms') {
      const allowed =
        perms.has('cms.manage') ||
        (action === 'read' && perms.has('panel.main.manage'));
      if (!allowed) {
        throw new DomainException({
          code: ERROR_CODES.FORBIDDEN,
          message: `Akses CMS (${action}) ditolak`,
          statusCode: HttpStatus.FORBIDDEN,
        });
      }
      return true;
    }

    if (resource === 'app_config') {
      if (action === 'read') {
        if (!perms.has('app_config.read') && !perms.has('app_config.manage')) {
          throw new DomainException({
            code: ERROR_CODES.FORBIDDEN,
            message: 'Akses lihat App Config ditolak',
            statusCode: HttpStatus.FORBIDDEN,
          });
        }
        return true;
      }

      // create, update, delete pada app_config hanya boleh oleh owner atau pemegang app_config.manage
      if (!perms.has('app_config.manage')) {
        throw new DomainException({
          code: ERROR_CODES.FORBIDDEN,
          message: `Aksi ${action} pada App Config hanya diizinkan untuk Owner`,
          statusCode: HttpStatus.FORBIDDEN,
        });
      }
      return true;
    }

    if (resource === 'rbac') {
      if (action === 'read') {
        const canRead =
          perms.has('rbac.role.manage') ||
          perms.has('rbac.permission.manage') ||
          perms.has('panel.main.manage');
        if (!canRead) {
          throw new DomainException({
            code: ERROR_CODES.FORBIDDEN,
            message: 'Akses lihat RBAC ditolak',
            statusCode: HttpStatus.FORBIDDEN,
          });
        }
        return true;
      }

      const canMutate =
        perms.has('rbac.role.manage') || perms.has('rbac.permission.manage');
      if (!canMutate) {
        throw new DomainException({
          code: ERROR_CODES.FORBIDDEN,
          message: `Aksi ${action} pada RBAC hanya diizinkan untuk Owner`,
          statusCode: HttpStatus.FORBIDDEN,
        });
      }
      return true;
    }

    return true;
  }
}