// src/modules/auth/services/token-session.service.ts
import { HttpStatus, Inject, Injectable } from '@nestjs/common';
import * as config from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { addSeconds, isExpired } from '@common/utils/date.util';
import { generatePrefixedId } from '@common/utils/id.util';
import { hashSha256 } from '@common/utils/hash.util';
import { DomainException } from '@common/errors/domain.exception';
import { ERROR_CODES } from '@common/errors/error-codes';
import authConfig from '@config/auth.config';
import { UserEntity } from '@modules/users/entities/user.entity';
import { RefreshTokensRepository } from '../repositories/refresh-tokens.repository';

export interface AuthSessionTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  refreshExpiresIn: number;
  sessionId: string;
  user: {
    id: string;
    email: string;
    fullName: string;
    ownerLabel?: string | null;
    avatarUrl?: string | null;
    role: {
      code: string;
      name: string;
      icon: string;
      color: string;
      panelKey: string;
      defaultRoute: string;
      canManageRoles: boolean;
    };
  };
}

@Injectable()
export class TokenSessionService {
  constructor(
    private readonly jwtService: JwtService,
    private readonly refreshTokensRepo: RefreshTokensRepository,
    @Inject(authConfig.KEY)
    private readonly authCfg: config.ConfigType<typeof authConfig>,
  ) {}

  async issueSession(
    user: UserEntity,
    clientType = 'web',
  ): Promise<AuthSessionTokens> {
    const sessionId = generatePrefixedId('ses');
    const roleCode = user.role?.code ?? 'client';

    const accessToken = await this.jwtService.signAsync(
      {
        sub: user.id,
        email: user.email,
        role: roleCode,
        panelKey: user.role?.panelKey ?? 'main_panel',
        sid: sessionId,
      },
      {
        secret: this.authCfg.jwtAccessSecret,
        expiresIn: this.authCfg.accessTtlSeconds,
      },
    );

    const rawRefreshToken = await this.jwtService.signAsync(
      {
        sub: user.id,
        sid: sessionId,
        jti: generatePrefixedId('rt'),
      },
      {
        secret: this.authCfg.jwtRefreshSecret,
        expiresIn: this.authCfg.refreshTtlSeconds,
      },
    );

    await this.refreshTokensRepo.createAndSave({
      userId: user.id,
      tokenHash: hashSha256(rawRefreshToken),
      expiresAt: addSeconds(this.authCfg.refreshTtlSeconds),
      revokedAt: null,
      replacedById: null,
      clientType,
    });

    return {
      accessToken,
      refreshToken: rawRefreshToken,
      expiresIn: this.authCfg.accessTtlSeconds,
      refreshExpiresIn: this.authCfg.refreshTtlSeconds,
      sessionId,
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        ownerLabel: user.ownerLabel ?? null,
        avatarUrl: user.avatarUrl ?? null,
        role: {
          code: roleCode,
          name: user.role?.name ?? roleCode,
          icon: user.role?.icon ?? 'tabler-user',
          color: user.role?.color ?? '#059669',
          panelKey: user.role?.panelKey ?? 'main_panel',
          defaultRoute: user.role?.defaultRoute ?? '/dashboard',
          canManageRoles: Boolean(user.role?.canManageRoles),
        },
      },
    };
  }

  async rotateRefreshToken(
    rawRefreshToken: string,
    clientType = 'web',
  ): Promise<AuthSessionTokens> {
    if (!rawRefreshToken) {
      throw new DomainException({
        code: ERROR_CODES.UNAUTHORIZED,
        message: 'Refresh token tidak ditemukan',
        statusCode: HttpStatus.UNAUTHORIZED,
      });
    }

    try {
      await this.jwtService.verifyAsync(rawRefreshToken, {
        secret: this.authCfg.jwtRefreshSecret,
      });
    } catch {
      throw new DomainException({
        code: ERROR_CODES.UNAUTHORIZED,
        message: 'Refresh token tidak valid atau kedaluwarsa',
        statusCode: HttpStatus.UNAUTHORIZED,
      });
    }

    const tokenHash = hashSha256(rawRefreshToken);
    const stored = await this.refreshTokensRepo.findValidByHash(tokenHash);
    if (!stored || stored.revokedAt || isExpired(stored.expiresAt)) {
      throw new DomainException({
        code: ERROR_CODES.UNAUTHORIZED,
        message: 'Refresh token sudah tidak aktif atau dicabut',
        statusCode: HttpStatus.UNAUTHORIZED,
      });
    }

    const user = stored.user;
    if (!user || !user.isActive) {
      throw new DomainException({
        code: ERROR_CODES.UNAUTHORIZED,
        message: 'Akun tidak aktif atau tidak ditemukan',
        statusCode: HttpStatus.UNAUTHORIZED,
      });
    }

    const nextSession = await this.issueSession(user, clientType);
    stored.revokedAt = new Date();
    await this.refreshTokensRepo.createAndSave(stored);

    return nextSession;
  }

  async revokeRefreshToken(rawRefreshToken?: string): Promise<void> {
    if (!rawRefreshToken) {
      return;
    }
    const tokenHash = hashSha256(rawRefreshToken);
    const stored = await this.refreshTokensRepo.findValidByHash(tokenHash);
    if (stored && !stored.revokedAt) {
      stored.revokedAt = new Date();
      await this.refreshTokensRepo.createAndSave(stored);
    }
  }
}
