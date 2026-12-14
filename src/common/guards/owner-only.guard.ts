import {
  CanActivate,
  ExecutionContext,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import { ActiveActor } from '@common/contracts/actor.type';
import { DomainException } from '@common/errors/domain.exception';
import { ERROR_CODES } from '@common/errors/error-codes';

@Injectable()
export class OwnerOnlyGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<{ user?: ActiveActor }>();
    const actor = request.user;

    if (!actor) {
      throw new DomainException({
        code: ERROR_CODES.UNAUTHORIZED,
        message: 'Autentikasi diperlukan',
        statusCode: HttpStatus.UNAUTHORIZED,
      });
    }

    if (actor.role !== 'owner') {
      throw new DomainException({
        code: ERROR_CODES.FORBIDDEN,
        message: 'Akses ditolak: fitur ini hanya dapat diubah oleh owner',
        statusCode: HttpStatus.FORBIDDEN,
      });
    }

    return true;
  }
}