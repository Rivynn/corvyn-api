import { randomBytes } from 'node:crypto';
import { HttpStatus, Inject, Injectable } from '@nestjs/common';
import * as config from '@nestjs/config';
import { requestContext } from '@common/context/request-context.storage';
import { PaginationQueryInput } from '@common/contracts/pagination.schema';
import { DomainException } from '@common/errors/domain.exception';
import { ERROR_CODES } from '@common/errors/error-codes';
import * as eventBusPort from '@common/ports/event-bus.port';
import * as unitOfWorkPort from '@common/ports/unit-of-work.port';
import { addMinutes, isExpired } from '@common/utils/date.util';
import {
  hashPassword,
  hashSha256,
  verifyPassword,
} from '@common/utils/hash.util';
import appConfig from '@config/app.config';
import { UsersRepository } from '@modules/users/repositories/users.repository';
import { PasswordChangeReason } from '../entities/password-history.entity';
import { PasswordHistoriesRepository } from '../repositories/password-histories.repository';
import { PasswordResetTokensRepository } from '../repositories/password-reset-tokens.repository';
import { RefreshTokensRepository } from '../repositories/refresh-tokens.repository';

export interface RequestClientMeta {
  ipAddress?: string | null;
  userAgent?: string | null;
}

@Injectable()
export class PasswordManagementService {
  constructor(
    private readonly usersRepo: UsersRepository,
    private readonly resetTokensRepo: PasswordResetTokensRepository,
    private readonly passwordHistoriesRepo: PasswordHistoriesRepository,
    private readonly refreshTokensRepo: RefreshTokensRepository,
    @Inject(unitOfWorkPort.UNIT_OF_WORK_PORT)
    private readonly uow: unitOfWorkPort.UnitOfWorkPort,
    @Inject(eventBusPort.EVENT_BUS_PORT)
    private readonly eventBus: eventBusPort.EventBusPort,
    @Inject(appConfig.KEY)
    private readonly appCfg: config.ConfigType<typeof appConfig>,
  ) {}

  async requestPasswordReset(
    email: string,
    meta: RequestClientMeta = {},
  ): Promise<{ requested: true; devResetToken?: string }> {
    const normalizedEmail = email.toLowerCase().trim();
    const user = await this.usersRepo.findByEmail(normalizedEmail);

    if (!user || !user.isActive) {
      return { requested: true };
    }

    await this.resetTokensRepo.invalidateActiveTokensForUser(user.id);

    const rawToken = randomBytes(32).toString('hex');
    const tokenHash = hashSha256(rawToken);
    const expiresAt = addMinutes(15);

    await this.resetTokensRepo.createAndSave({
      userId: user.id,
      tokenHash,
      expiresAt,
      usedAt: null,
      requestedIp: meta.ipAddress ?? null,
      userAgent: meta.userAgent ? meta.userAgent.slice(0, 255) : null,
    });

    this.eventBus.emit('auth.password_reset_requested', {
      userId: user.id,
      email: user.email,
      expiresAt: expiresAt.toISOString(),
    });

    const isDev = this.appCfg.nodeEnv !== 'production';
    return {
      requested: true,
      ...(isDev ? { devResetToken: rawToken } : {}),
    };
  }

  async confirmPasswordReset(
    rawToken: string,
    newPassword: string,
    meta: RequestClientMeta = {},
  ): Promise<{ resetCompleted: true }> {
    const tokenHash = hashSha256(rawToken.trim());
    const resetRecord = await this.resetTokensRepo.findByTokenHash(tokenHash);

    if (
      !resetRecord ||
      resetRecord.usedAt ||
      isExpired(resetRecord.expiresAt) ||
      !resetRecord.user
    ) {
      throw new DomainException({
        code: ERROR_CODES.UNAUTHORIZED,
        message: 'Token reset password tidak valid atau sudah kedaluwarsa',
        statusCode: HttpStatus.UNAUTHORIZED,
      });
    }

    const user = resetRecord.user;
    if (!user.isActive) {
      throw new DomainException({
        code: ERROR_CODES.FORBIDDEN,
        message: 'Akun sedang dinonaktifkan',
        statusCode: HttpStatus.FORBIDDEN,
      });
    }

    await this.assertNotReusingRecentPassword(user.id, newPassword);

    const newHash = hashPassword(newPassword);
    const traceId = requestContext.getTraceId();

    await this.uow.runInTransaction(async (tx) => {
      user.passwordHash = newHash;
      if (user.authProvider === 'google') {
        user.authProvider = 'hybrid';
      }
      await this.usersRepo.createAndSave(user, tx);

      resetRecord.usedAt = new Date();
      await this.resetTokensRepo.createAndSave(resetRecord, tx);

      await this.passwordHistoriesRepo.createAndSave(
        {
          userId: user.id,
          passwordHash: newHash,
          changeReason: 'reset_password',
          changedIp: meta.ipAddress ?? null,
          userAgent: meta.userAgent ? meta.userAgent.slice(0, 255) : null,
          traceId,
        },
        tx,
      );
    });

    await this.refreshTokensRepo.revokeAllActiveForUser(user.id);

    this.eventBus.emit('auth.activity', {
      action: 'auth.password_reset',
      entityType: 'user',
      entityId: user.id,
      summary: `Password akun ${user.email} berhasil di-reset`,
      severity: 'warning',
      actorId: user.id,
      actorRole: user.role?.code ?? null,
    });

    return { resetCompleted: true };
  }

  async changePassword(
    userId: string,
    currentPassword: string,
    newPassword: string,
    meta: RequestClientMeta = {},
  ): Promise<{ changed: true }> {
    const user = await this.usersRepo.findByIdWithPassword(userId);
    if (!user || !user.passwordHash) {
      throw new DomainException({
        code: ERROR_CODES.BAD_REQUEST ?? ERROR_CODES.VALIDATION_ERROR,
        message: 'Akun ini belum memiliki password lokal',
        statusCode: HttpStatus.BAD_REQUEST,
      });
    }

    if (!verifyPassword(currentPassword, user.passwordHash)) {
      throw new DomainException({
        code: ERROR_CODES.UNAUTHORIZED,
        message: 'Password saat ini tidak sesuai',
        statusCode: HttpStatus.UNAUTHORIZED,
      });
    }

    await this.assertNotReusingRecentPassword(user.id, newPassword);

    const newHash = hashPassword(newPassword);
    const traceId = requestContext.getTraceId();

    await this.uow.runInTransaction(async (tx) => {
      user.passwordHash = newHash;
      await this.usersRepo.createAndSave(user, tx);

      await this.passwordHistoriesRepo.createAndSave(
        {
          userId: user.id,
          passwordHash: newHash,
          changeReason: 'change_password',
          changedIp: meta.ipAddress ?? null,
          userAgent: meta.userAgent ? meta.userAgent.slice(0, 255) : null,
          traceId,
        },
        tx,
      );
    });

    await this.refreshTokensRepo.revokeAllActiveForUser(user.id);

    return { changed: true };
  }

  async recordInitialPassword(
    userId: string,
    passwordHash: string,
    reason: PasswordChangeReason = 'register',
    meta: RequestClientMeta = {},
  ): Promise<void> {
    await this.passwordHistoriesRepo.createAndSave({
      userId,
      passwordHash,
      changeReason: reason,
      changedIp: meta.ipAddress ?? null,
      userAgent: meta.userAgent ? meta.userAgent.slice(0, 255) : null,
      traceId: requestContext.getTraceId(),
    });
  }

  async getPasswordHistory(userId: string, query: PaginationQueryInput) {
    const page = await this.passwordHistoriesRepo.paginateByUserId(
      userId,
      query,
    );
    return {
      items: page.items.map((item) => ({
        id: item.id,
        changeReason: item.changeReason,
        changedIp: item.changedIp ?? null,
        userAgent: item.userAgent ?? null,
        traceId: item.traceId ?? null,
        createdAt: item.createdAt,
      })),
      pagination: page.pagination,
    };
  }

  private async assertNotReusingRecentPassword(
    userId: string,
    candidatePlainPassword: string,
  ): Promise<void> {
    const recent = await this.passwordHistoriesRepo.findRecentByUserId(
      userId,
      5,
    );
    const isReused = recent.some((entry) =>
      verifyPassword(candidatePlainPassword, entry.passwordHash),
    );

    if (isReused) {
      throw new DomainException({
        code: ERROR_CODES.VALIDATION_ERROR,
        message:
          'Password baru tidak boleh sama dengan 5 password terakhir yang pernah digunakan',
        statusCode: HttpStatus.BAD_REQUEST,
      });
    }
  }
}
