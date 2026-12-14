// src/common/guards/profile-access.guard.ts
import {
  CanActivate,
  ExecutionContext,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import { ActiveActor } from '@common/contracts/actor.type';
import { DomainException } from '@common/errors/domain.exception';
import { ERROR_CODES } from '@common/errors/error-codes';
import { SYSTEM_ROLE_CODES } from '@modules/rbac/types/rbac.types';

@Injectable()
export class ProfileAccessGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<{
      user?: ActiveActor;
      params?: Record<string, string | undefined>;
    }>();
    const actor = request.user;

    if (!actor) {
      throw new DomainException({
        code: ERROR_CODES.UNAUTHORIZED,
        message: 'Autentikasi diperlukan',
        statusCode: HttpStatus.UNAUTHORIZED,
      });
    }

    const targetUserId = request.params?.userId ?? request.params?.id;
    const isSelf = Boolean(targetUserId && actor.userId === targetUserId);
    const isPrivileged =
      actor.role === SYSTEM_ROLE_CODES.OWNER ||
      actor.role === SYSTEM_ROLE_CODES.ADMIN;

    if (!isSelf && !isPrivileged) {
      throw new DomainException({
        code: ERROR_CODES.FORBIDDEN,
        message:
          'Akses ditolak: profil hanya dapat diubah atau diakses oleh pemilik akun, admin, atau owner',
        statusCode: HttpStatus.FORBIDDEN,
      });
    }

    return true;
  }
}