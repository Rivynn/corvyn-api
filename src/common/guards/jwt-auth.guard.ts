import {
  CanActivate,
  ExecutionContext,
  HttpStatus,
  Inject,
  Injectable,
} from '@nestjs/common';
import * as config from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { Request } from 'express';
import { ActiveActor, ClientPlatform } from '@common/contracts/actor.type';
import { IS_PUBLIC_KEY } from '@common/decorators/public.decorator';
import { DomainException } from '@common/errors/domain.exception';
import { ERROR_CODES } from '@common/errors/error-codes';
import authConfig from '@config/auth.config';
import { UsersRepository } from '@modules/users/repositories/users.repository';

interface AccessTokenPayload {
  sub: string;
  publicId?: string | null;
  sid?: string;
  roleCode?: string;
  role?: string;
  clientType?: ClientPlatform;
  type?: string;
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwtService: JwtService,
    private readonly usersRepo: UsersRepository,
    @Inject(authConfig.KEY)
    private readonly authCfg: config.ConfigType<typeof authConfig>,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) {
      return true;
    }

    const request = context
      .switchToHttp()
      .getRequest<Request & { user?: ActiveActor }>();
    const token = this.extractBearerToken(request);

    if (!token) {
      throw new DomainException({
        code: ERROR_CODES.UNAUTHORIZED,
        message: 'Access token tidak ditemukan',
        statusCode: HttpStatus.UNAUTHORIZED,
      });
    }

    const payload = await this.verifyAccessToken(token);
    const user = await this.usersRepo.findByIdWithRole(payload.sub);

    if (!user) {
      throw new DomainException({
        code: ERROR_CODES.UNAUTHORIZED,
        message: 'Akun pengguna tidak ditemukan',
        statusCode: HttpStatus.UNAUTHORIZED,
      });
    }

    if (!user.isActive) {
      throw new DomainException({
        code: ERROR_CODES.FORBIDDEN,
        message: 'Akun sedang dinonaktifkan',
        statusCode: HttpStatus.FORBIDDEN,
      });
    }

    const permissions = (user.role?.permissions ?? []).map((p) => p.code);

    request.user = {
      userId: user.id,
      publicId: user.publicId ?? payload.publicId ?? null,
      role: user.role?.code ?? payload.roleCode ?? payload.role ?? '',
      permissions,
      sessionId: payload.sid,
      clientType: payload.clientType ?? 'web',
    };

    return true;
  }

  private extractBearerToken(request: Request): string | null {
    const authHeader = request.headers.authorization;
    if (!authHeader || typeof authHeader !== 'string') {
      return null;
    }

    const [scheme, token] = authHeader.trim().split(/\s+/);
    if (!scheme || !token || scheme.toLowerCase() !== 'bearer') {
      return null;
    }

    return token.trim();
  }

  private async verifyAccessToken(token: string): Promise<AccessTokenPayload> {
    try {
      const payload = await this.jwtService.verifyAsync<AccessTokenPayload>(
        token,
        {
          secret: this.authCfg.jwtAccessSecret,
        },
      );

      if (!payload?.sub || (payload.type && payload.type !== 'access')) {
        throw new DomainException({
          code: ERROR_CODES.UNAUTHORIZED,
          message: 'Tipe token tidak valid untuk akses API',
          statusCode: HttpStatus.UNAUTHORIZED,
        });
      }

      return payload;
    } catch (error) {
      if (error instanceof DomainException) {
        throw error;
      }

      throw new DomainException({
        code: ERROR_CODES.UNAUTHORIZED,
        message: 'Access token tidak valid atau sudah kedaluwarsa',
        statusCode: HttpStatus.UNAUTHORIZED,
      });
    }
  }
}
