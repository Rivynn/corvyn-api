// src/modules/auth/services/token-session.service.ts
import { HttpStatus, Inject, Injectable } from '@nestjs/common';
import * as config from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { ActiveActor } from '@common/contracts/actor.type';
import { DomainException } from '@common/errors/domain.exception';
import { ERROR_CODES } from '@common/errors/error-codes';
import { addSeconds, isExpired } from '@common/utils/date.util';
import { parseDeviceLabel } from '@common/utils/device.util';
import { hashSha256 } from '@common/utils/hash.util';
import { generatePrefixedId } from '@common/utils/id.util';
import authConfig from '@config/auth.config';
import { UserEntity } from '@modules/users/entities/user.entity';
import { RefreshTokensRepository } from '../repositories/refresh-tokens.repository';

export interface SessionClientMeta {
  ipAddress?: string | null;
  userAgent?: string | null;
}

export interface AuthSessionTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  refreshExpiresIn: number;
  sessionId: string;
  user: {
    id: string;
    email: string;
    username: string;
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

export interface ActiveSessionView {
  sessionId: string;
  isCurrent: boolean;
  status: 'ACTIVE';
  device: {
    clientType: string;
    deviceName: string;
    ipAddress: string | null;
    userAgent: string | null;
  };
  user: {
    id: string;
    username: string;
    fullName: string;
    email: string;
    avatarUrl: string | null;
    role: {
      code: string;
      name: string;
    } | null;
  };
  createdAt: Date;
  lastUsedAt: Date;
  expiresAt: Date;
}

export interface ListSessionsQuery {
  userId?: string;
  all?: boolean;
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
    meta: SessionClientMeta = {},
  ): Promise<AuthSessionTokens> {
    const sessionId = generatePrefixedId('ses');
    const roleCode = user.role?.code ?? 'client';
    const now = new Date();
    const deviceName = parseDeviceLabel(meta.userAgent, clientType);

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
      deviceName,
      userAgent: meta.userAgent ?? null,
      ipAddress: meta.ipAddress ?? null,
      lastUsedAt: now,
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
        username: user.username,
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
    meta: SessionClientMeta = {},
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

    const nextSession = await this.issueSession(user, clientType, meta);
    stored.revokedAt = new Date();
    stored.lastUsedAt = new Date();
    stored.replacedById = nextSession.sessionId;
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
      stored.lastUsedAt = new Date();
      await this.refreshTokensRepo.createAndSave(stored);
    }
  }

  async listActiveSessions(
    actor: ActiveActor,
    query: ListSessionsQuery = {},
  ): Promise<ActiveSessionView[]> {
    const isPrivileged =
      actor.role === 'owner' ||
      actor.role === 'admin' ||
      Boolean(actor.permissions?.includes('users:read'));

    let targetUserId: string | undefined = actor.userId;

    if (query.all && isPrivileged) {
      targetUserId = undefined;
    } else if (query.userId) {
      if (query.userId !== actor.userId && !isPrivileged) {
        throw new DomainException({
          code: ERROR_CODES.FORBIDDEN,
          message: 'Kamu tidak memiliki izin melihat sesi pengguna lain',
          statusCode: HttpStatus.FORBIDDEN,
        });
      }
      targetUserId = query.userId;
    }

    const sessions = await this.refreshTokensRepo.findActiveSessions({
      userId: targetUserId,
    });

    return sessions.map((s) => ({
      sessionId: s.id,
      isCurrent: Boolean(actor.sessionId && s.id === actor.sessionId),
      status: 'ACTIVE',
      device: {
        clientType: s.clientType,
        deviceName:
          s.deviceName ?? parseDeviceLabel(s.userAgent, s.clientType),
        ipAddress: s.ipAddress ?? null,
        userAgent: s.userAgent ?? null,
      },
      user: {
        id: s.user?.id ?? s.userId,
        username: s.user?.username ?? '-',
        fullName: s.user?.fullName ?? 'Unknown User',
        email: s.user?.email ?? '-',
        avatarUrl: s.user?.avatarUrl ?? null,
        role: s.user?.role
          ? {
            code: s.user.role.code,
            name: s.user.role.name,
          }
          : null,
      },
      createdAt: s.createdAt,
      lastUsedAt: s.lastUsedAt ?? s.createdAt,
      expiresAt: s.expiresAt,
    }));
  }

  async revokeAllUserSessions(
    userId: string,
  ): Promise<{ revokedCount: number }> {
    const revokedCount = await this.refreshTokensRepo.revokeAllByUserId(userId);
    return { revokedCount };
  }

  async revokeSpecificSession(
    actor: ActiveActor,
    sessionId: string,
  ): Promise<{
    revoked: true;
    sessionId: string;
    revokedUser: {
      id: string;
      username: string;
      fullName: string;
    };
    deviceName: string;
  }> {
    const session = await this.refreshTokensRepo.findByIdWithUser(sessionId);
    if (!session) {
      throw DomainException.notFound('Session', sessionId);
    }

    const isOwnerOfSession = session.userId === actor.userId;
    const isPrivileged =
      actor.role === 'owner' ||
      actor.role === 'admin' ||
      Boolean(actor.permissions?.includes('users:manage'));

    if (!isOwnerOfSession && !isPrivileged) {
      throw new DomainException({
        code: ERROR_CODES.FORBIDDEN,
        message: 'Kamu tidak memiliki izin mencabut sesi pengguna lain',
        statusCode: HttpStatus.FORBIDDEN,
      });
    }

    if (!session.revokedAt) {
      await this.refreshTokensRepo.revokeById(session.id);
    }

    return {
      revoked: true,
      sessionId: session.id,
      revokedUser: {
        id: session.user?.id ?? session.userId,
        username: session.user?.username ?? '-',
        fullName: session.user?.fullName ?? 'Unknown User',
      },
      deviceName:
        session.deviceName ??
        parseDeviceLabel(session.userAgent, session.clientType),
    };
  }
}