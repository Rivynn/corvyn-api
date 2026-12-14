import { HttpStatus, Injectable } from '@nestjs/common';
import { ActiveActor } from '@common/contracts/actor.type';
import { DomainException } from '@common/errors/domain.exception';
import { ERROR_CODES } from '@common/errors/error-codes';
import { UsersRepository } from '@modules/users/repositories/users.repository';
import { UserProfileService } from '@modules/users/services/user-profile.service';
import { CompleteProfileInput } from '../dto/auth.schema';

@Injectable()
export class AccountSessionService {
  constructor(
    private readonly usersRepo: UsersRepository,
    private readonly userProfileService: UserProfileService,
  ) {}

  async getCurrentAccount(actor: ActiveActor) {
    const user = await this.usersRepo.findByIdWithRole(actor.userId);
    if (!user) {
      throw new DomainException({
        code: ERROR_CODES.UNAUTHORIZED,
        message: 'Akun pengguna tidak ditemukan',
        statusCode: HttpStatus.UNAUTHORIZED,
      });
    }

    const profile = await this.userProfileService.ensureProfile(user.id, {
      displayName: user.fullName,
    });

    const permissions = (user.role?.permissions ?? []).map((p) => p.code);
    const needsProfileCompletion = !user.phoneNumber || !user.username;

    return {
      id: user.id,
      email: user.email,
      username: user.username,
      fullName: user.fullName,
      phoneNumber: user.phoneNumber ?? null,
      avatarUrl: user.avatarUrl ?? null,
      authProvider: user.authProvider,
      ownerLabel: user.ownerLabel ?? null,
      isActive: user.isActive,
      needsProfileCompletion,
      sessionId: actor.sessionId ?? null,
      role: user.role
        ? {
          id: user.role.id,
          code: user.role.code,
          name: user.role.name,
          panelKey: user.role.panelKey,
          defaultRoute: user.role.defaultRoute,
          isSingleAccount: user.role.isSingleAccount,
          canManageRoles: user.role.canManageRoles,
        }
        : null,
      permissions,
      profile,
    };
  }

  async completeProfile(actor: ActiveActor, input: CompleteProfileInput) {
    const user = await this.usersRepo.findByIdWithRole(actor.userId);
    if (!user) {
      throw new DomainException({
        code: ERROR_CODES.UNAUTHORIZED,
        message: 'Akun pengguna tidak ditemukan',
        statusCode: HttpStatus.UNAUTHORIZED,
      });
    }

    if (input.username) {
      const normalizedUsername = input.username.toLowerCase().trim();
      if (normalizedUsername !== user.username?.toLowerCase()) {
        const existing =
          await this.usersRepo.findByUsername(normalizedUsername);
        if (existing && existing.id !== user.id) {
          throw DomainException.conflict(
            `Username "${normalizedUsername}" sudah digunakan`,
          );
        }
        user.username = normalizedUsername;
      }
    }

    if (input.fullName?.trim()) {
      user.fullName = input.fullName.trim();
    }

    const normalizedPhone = input.phoneNumber.trim();
    user.phoneNumber = normalizedPhone;

    await this.usersRepo.createAndSave(user);
    await this.userProfileService.updateProfileByUserId(user.id, {
      displayName: user.fullName,
      phoneNumber: normalizedPhone,
    });

    return this.getCurrentAccount(actor);
  }
}