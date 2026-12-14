import { HttpStatus, Inject, Injectable } from '@nestjs/common';
import * as config from '@nestjs/config';
import { createId } from '@paralleldrive/cuid2';
import { DomainException } from '@common/errors/domain.exception';
import { ERROR_CODES } from '@common/errors/error-codes';
import { parseDeviceLabel } from '@common/utils/device.util';
import {
  buildUsernameBase,
  formatUsernameCandidate,
} from '@common/utils/username.util';
import authConfig from '@config/auth.config';
import {
  GoogleTokenAdapter,
  VerifiedGoogleProfile,
} from '@infrastructure/adapters/google-token.adapter';
import { NotificationAutomationService } from '@modules/notifications/services/notification-automation.service';
import { RoleEntity } from '@modules/rbac/entities/role.entity';
import { RolesRepository } from '@modules/rbac/repositories/roles.repository';
import { UserEntity } from '@modules/users/entities/user.entity';
import { UsersRepository } from '@modules/users/repositories/users.repository';
import { UserProfileService } from '@modules/users/services/user-profile.service';
import { GoogleAuthInput } from '../dto/auth.schema';
import { LoginAuditService } from './login-audit.service';
import {
  AuthSessionTokens,
  TokenSessionService,
} from './token-session.service';

export interface GoogleAuthMeta {
  ipAddress?: string | null;
  userAgent?: string | null;
}

@Injectable()
export class GoogleAuthService {
  constructor(
    private readonly googleTokenAdapter: GoogleTokenAdapter,
    private readonly usersRepo: UsersRepository,
    private readonly rolesRepo: RolesRepository,
    private readonly userProfileService: UserProfileService,
    private readonly tokenSessionService: TokenSessionService,
    private readonly loginAuditService: LoginAuditService,
    private readonly notificationAutomation: NotificationAutomationService,
    @Inject(authConfig.KEY)
    private readonly authCfg: config.ConfigType<typeof authConfig>,
  ) {}

  async authenticateWithGoogle(
    input: GoogleAuthInput,
    meta: GoogleAuthMeta = {},
  ): Promise<AuthSessionTokens> {
    const profile = await this.verifyGoogleProfileOrAudit(input, meta);

    const existingUser =
      (await this.usersRepo.findByGoogleSub(profile.sub)) ??
      (await this.usersRepo.findByEmail(profile.email));

    if (existingUser) {
      if (!existingUser.isActive) {
        await this.recordFailedAttempt(
          profile.email,
          input,
          meta,
          'ACCOUNT_INACTIVE',
          existingUser.id,
        );
        throw new DomainException({
          code: ERROR_CODES.FORBIDDEN,
          message: 'Akun sedang dinonaktifkan',
          statusCode: HttpStatus.FORBIDDEN,
        });
      }

      const syncedUser = await this.linkAndUpdateGoogleUser(
        existingUser,
        profile,
        input.phoneNumber,
      );
      await this.recordSuccessAttempt(
        syncedUser.id,
        syncedUser.email,
        input,
        meta,
      );

      void this.notificationAutomation
        .notifyUserLogin({
          userId: syncedUser.id,
          deviceName: parseDeviceLabel(meta.userAgent, input.clientType),
          ipAddress: meta.ipAddress ?? null,
          method: 'google',
        })
        .catch(() => {
          // Jangan gagalkan alur login jika pengiriman notifikasi bermasalah
        });

      return this.tokenSessionService.issueSession(
        syncedUser,
        input.clientType,
        meta,
      );
    }

    if (!input.phoneNumber?.trim()) {
      await this.recordFailedAttempt(
        profile.email,
        input,
        meta,
        'PHONE_NUMBER_REQUIRED',
      );
      throw new DomainException({
        code: 'PHONE_NUMBER_REQUIRED',
        message:
          'Nomor HP wajib diisi untuk melengkapi pendaftaran akun baru melalui Google',
        statusCode: HttpStatus.UNPROCESSABLE_ENTITY,
      });
    }

    const defaultRole = await this.resolveDefaultRoleOrAudit(
      profile.email,
      input,
      meta,
    );

    const resolvedFullName = (
      input.fullName?.trim() || profile.fullName
    ).trim();
    const generatedUsername = await this.generateUniqueUsername(
      resolvedFullName,
      profile.email,
    );
    const normalizedPhone = input.phoneNumber.trim();

    const createdUser = await this.usersRepo.createAndSave({
      publicId: `usr_${createId()}`,
      email: profile.email.toLowerCase().trim(),
      username: generatedUsername,
      fullName: resolvedFullName,
      phoneNumber: normalizedPhone,
      googleSub: profile.sub,
      avatarUrl: profile.avatarUrl ?? null,
      authProvider: 'google',
      isActive: true,
      roleId: defaultRole.id,
      role: defaultRole,
    });

    await this.userProfileService.ensureProfile(createdUser.id, {
      displayName: createdUser.fullName,
    });
    await this.userProfileService.updateProfileByUserId(createdUser.id, {
      phoneNumber: normalizedPhone,
    });

    await this.recordSuccessAttempt(
      createdUser.id,
      createdUser.email,
      input,
      meta,
    );

    void this.notificationAutomation
      .notifyUserLogin({
        userId: createdUser.id,
        deviceName: parseDeviceLabel(meta.userAgent, input.clientType),
        ipAddress: meta.ipAddress ?? null,
        method: 'google',
      })
      .catch(() => {
        // Jangan gagalkan alur login jika pengiriman notifikasi bermasalah
      });

    return this.tokenSessionService.issueSession(
      createdUser,
      input.clientType,
      meta,
    );
  }

  private async generateUniqueUsername(
    fullName: string,
    email: string,
  ): Promise<string> {
    const base = buildUsernameBase(fullName, email);
    let candidate = formatUsernameCandidate(base, 0);
    let attempt = 1;

    while (await this.usersRepo.existsByUsername(candidate)) {
      candidate = formatUsernameCandidate(base, attempt);
      attempt += 1;
    }

    return candidate;
  }

  private async verifyGoogleProfileOrAudit(
    input: GoogleAuthInput,
    meta: GoogleAuthMeta,
  ): Promise<VerifiedGoogleProfile> {
    try {
      return await this.googleTokenAdapter.verifyIdToken(input.idToken);
    } catch (error) {
      await this.recordFailedAttempt(
        'unknown@google.oauth',
        input,
        meta,
        'INVALID_GOOGLE_TOKEN',
      );
      throw error;
    }
  }

  private async resolveDefaultRoleOrAudit(
    email: string,
    input: GoogleAuthInput,
    meta: GoogleAuthMeta,
  ): Promise<RoleEntity> {
    const role = await this.rolesRepo.findByCode(
      this.authCfg.defaultRegisterRoleCode,
    );

    if (!role) {
      await this.recordFailedAttempt(
        email,
        input,
        meta,
        'DEFAULT_ROLE_NOT_FOUND',
      );
      throw new DomainException({
        code: ERROR_CODES.RESOURCE_NOT_FOUND,
        message: `Role default "${this.authCfg.defaultRegisterRoleCode}" belum tersedia`,
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      });
    }

    return role;
  }

  private async linkAndUpdateGoogleUser(
    user: UserEntity,
    profile: VerifiedGoogleProfile,
    phoneNumber?: string,
  ): Promise<UserEntity> {
    if (!user.publicId) {
      user.publicId = `usr_${createId()}`;
    }
    user.googleSub = user.googleSub ?? profile.sub;
    user.avatarUrl = profile.avatarUrl ?? user.avatarUrl;
    if (!user.username) {
      user.username = await this.generateUniqueUsername(
        user.fullName,
        user.email,
      );
    }
    if (phoneNumber?.trim() && !user.phoneNumber) {
      user.phoneNumber = phoneNumber.trim();
    }
    if (user.authProvider === 'local') {
      user.authProvider = 'hybrid';
    }
    return this.usersRepo.createAndSave(user);
  }

  private async recordSuccessAttempt(
    userId: string,
    email: string,
    input: GoogleAuthInput,
    meta: GoogleAuthMeta,
  ): Promise<void> {
    await this.loginAuditService.recordAttempt({
      userId,
      email,
      method: 'google',
      status: 'SUCCESS',
      failureReason: null,
      ipAddress: meta.ipAddress ?? null,
      userAgent: meta.userAgent ?? null,
      clientType: input.clientType ?? 'web',
    });
  }

  private async recordFailedAttempt(
    email: string,
    input: GoogleAuthInput,
    meta: GoogleAuthMeta,
    failureReason: string,
    userId?: string,
  ): Promise<void> {
    await this.loginAuditService.recordAttempt({
      userId: userId ?? null,
      email,
      method: 'google',
      status: 'FAILED',
      failureReason,
      ipAddress: meta.ipAddress ?? null,
      userAgent: meta.userAgent ?? null,
      clientType: input.clientType ?? 'web',
    });
  }
}
