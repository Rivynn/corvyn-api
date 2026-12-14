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
  PermissionMatchMode,
  REQUIRED_PERMISSIONS_KEY,
  REQUIRED_PERMISSIONS_MODE_KEY,
} from '@common/decorators/require-permissions.decorator';
import { DomainException } from '@common/errors/domain.exception';
import { ERROR_CODES } from '@common/errors/error-codes';

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) {
      return true;
    }

    const required = this.reflector.getAllAndOverride<string[]>(
      REQUIRED_PERMISSIONS_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!required || required.length === 0) {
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

    const granted = new Set<string>(actor.permissions ?? []);
    const mode =
      this.reflector.getAllAndOverride<PermissionMatchMode>(
        REQUIRED_PERMISSIONS_MODE_KEY,
        [context.getHandler(), context.getClass()],
      ) ?? 'all';

    const allowed =
      mode === 'any'
        ? required.some((code) => granted.has(code))
        : required.every((code) => granted.has(code));

    if (!allowed) {
      throw new DomainException({
        code: ERROR_CODES.FORBIDDEN,
        message: `Akses ditolak: membutuhkan izin (${required.join(', ')})`,
        statusCode: HttpStatus.FORBIDDEN,
      });
    }

    return true;
  }
}