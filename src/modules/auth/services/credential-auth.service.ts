import { HttpStatus, Inject, Injectable } from '@nestjs/common';
import * as config from '@nestjs/config';
import { createId } from '@paralleldrive/cuid2';
import { DomainException } from '@common/errors/domain.exception';
import { ERROR_CODES } from '@common/errors/error-codes';
import { parseDeviceLabel } from '@common/utils/device.util';
import { hashPassword, verifyPassword } from '@common/utils/hash.util';
import authConfig from '@config/auth.config';
import { NotificationAutomationService } from '@modules/notifications/services/notification-automation.service';
import { RoleEntity } from '@modules/rbac/entities/role.entity';
import { RolesRepository } from '@modules/rbac/repositories/roles.repository';
import { UsersRepository } from '@modules/users/repositories/users.repository';
import { UserProfileService } from '@modules/users/services/user-profile.service';
import { LoginManualInput, RegisterManualInput } from '../dto/auth.schema';
import { LoginAuditService } from './login-audit.service';
import { PasswordManagementService } from './password-management.service';
import {
  AuthSessionTokens,
  TokenSessionService,
} from './token-session.service';

export interface CredentialAuthMeta {
  ipAddress?: string | null;
  userAgent?: string | null;
}

@Injectable()
export class CredentialAuthService {
  constructor(
    private readonly usersRepo: UsersRepository,
    private readonly rolesRepo: RolesRepository,
    private readonly userProfileService: UserProfileService,
    private readonly tokenSessionService: TokenSessionService,
    private readonly loginAuditService: LoginAuditService,
    private readonly passwordManagementService: PasswordManagementService,
    private readonly notificationAutomation: NotificationAutomationService,
    @Inject(authConfig.KEY)
    private readonly authCfg: config.ConfigType<typeof authConfig>,
  ) {}

  async registerManual(
    input: RegisterManualInput,
    meta: CredentialAuthMeta = {},
  ): Promise<AuthSessionTokens> {
    const normalizedEmail = input.email.toLowerCase().trim();
    const normalizedUsername = input.username.toLowerCase().trim();
    const normalizedPhone = input.phoneNumber.trim();

    const existingEmail = await this.usersRepo.findByEmail(normalizedEmail);
    if (existingEmail) {
      throw DomainException.conflict(
        `Email "${normalizedEmail}" sudah terdaftar`,
      );
    }

    const existingUsername =
      await this.usersRepo.findByUsername(normalizedUsername);
    if (existingUsername) {
      throw DomainException.conflict(
        `Username "${normalizedUsername}" sudah digunakan`,
      );
    }

    const defaultRole = await this.resolvePublicDefaultRole();
    const passwordHash = hashPassword(input.password);

    const createdUser = await this.usersRepo.createAndSave({
      publicId: `usr_${createId()}`,
      email: normalizedEmail,
      username: normalizedUsername,
      fullName: input.fullName.trim(),
      phoneNumber: normalizedPhone,
      passwordHash,
      authProvider: 'local',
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

    await this.passwordManagementService.recordInitialPassword(
      createdUser.id,
      passwordHash,
      'register',
      meta,
    );

    return this.tokenSessionService.issueSession(
      createdUser,
      input.clientType,
      meta,
    );
  }

  async loginManual(
    input: LoginManualInput,
    meta: CredentialAuthMeta = {},
  ): Promise<AuthSessionTokens> {
    const identifier = input.identifier.toLowerCase().trim();
    const user = await this.usersRepo.findByIdentifierWithPassword(identifier);
    const auditTarget = user?.email ?? identifier;

    if (!user) {
      await this.recordFailedLogin(auditTarget, input, meta, 'USER_NOT_FOUND');
      throw new DomainException({
        code: ERROR_CODES.UNAUTHORIZED,
        message: 'Username/email atau password tidak valid',
        statusCode: HttpStatus.UNAUTHORIZED,
      });
    }

    if (!user.passwordHash) {
      await this.recordFailedLogin(
        auditTarget,
        input,
        meta,
        'MISSING_PASSWORD_HASH',
        user.id,
      );
      throw new DomainException({
        code: ERROR_CODES.UNAUTHORIZED,
        message: 'Username/email atau password tidak valid',
        statusCode: HttpStatus.UNAUTHORIZED,
      });
    }

    if (!user.isActive) {
      await this.recordFailedLogin(
        auditTarget,
        input,
        meta,
        'ACCOUNT_INACTIVE',
        user.id,
      );
      throw new DomainException({
        code: ERROR_CODES.FORBIDDEN,
        message: 'Akun sedang dinonaktifkan',
        statusCode: HttpStatus.FORBIDDEN,
      });
    }

    const isPasswordValid = verifyPassword(input.password, user.passwordHash);
    if (!isPasswordValid) {
      await this.recordFailedLogin(
        auditTarget,
        input,
        meta,
        'INVALID_PASSWORD',
        user.id,
      );
      throw new DomainException({
        code: ERROR_CODES.UNAUTHORIZED,
        message: 'Username/email atau password tidak valid',
        statusCode: HttpStatus.UNAUTHORIZED,
      });
    }

    await this.recordSuccessLogin(user.id, user.email, input, meta);

    void this.notificationAutomation
      .notifyUserLogin({
        userId: user.id,
        deviceName: parseDeviceLabel(meta.userAgent, input.clientType),
        ipAddress: meta.ipAddress ?? null,
        method: 'manual',
      })
      .catch(() => {
        // Jangan gagalkan alur login jika pengiriman notifikasi bermasalah
      });

    return this.tokenSessionService.issueSession(user, input.clientType, meta);
  }

  private async resolvePublicDefaultRole(): Promise<RoleEntity> {
    const role = await this.rolesRepo.findByCode(
      this.authCfg.defaultRegisterRoleCode,
    );

    if (!role) {
      throw new DomainException({
        code: ERROR_CODES.RESOURCE_NOT_FOUND,
        message: `Role default "${this.authCfg.defaultRegisterRoleCode}" belum tersedia di database`,
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      });
    }

    if (role.isSingleAccount) {
      throw new DomainException({
        code: ERROR_CODES.FORBIDDEN,
        message: 'Registrasi publik tidak diizinkan untuk role akun tunggal',
        statusCode: HttpStatus.FORBIDDEN,
      });
    }

    return role;
  }

  private async recordSuccessLogin(
    userId: string,
    email: string,
    input: LoginManualInput,
    meta: CredentialAuthMeta,
  ): Promise<void> {
    await this.loginAuditService.recordAttempt({
      userId,
      email,
      method: 'manual',
      status: 'SUCCESS',
      failureReason: null,
      ipAddress: meta.ipAddress ?? null,
      userAgent: meta.userAgent ?? null,
      clientType: input.clientType ?? 'web',
    });
  }

  private async recordFailedLogin(
    email: string,
    input: LoginManualInput,
    meta: CredentialAuthMeta,
    failureReason: string,
    userId?: string,
  ): Promise<void> {
    await this.loginAuditService.recordAttempt({
      userId: userId ?? null,
      email,
      method: 'manual',
      status: 'FAILED',
      failureReason,
      ipAddress: meta.ipAddress ?? null,
      userAgent: meta.userAgent ?? null,
      clientType: input.clientType ?? 'web',
    });
  }
}
