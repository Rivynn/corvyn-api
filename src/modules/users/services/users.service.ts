import { HttpStatus, Injectable } from '@nestjs/common';
import { PaginationQueryInput } from '@common/contracts/pagination.schema';
import { DomainException } from '@common/errors/domain.exception';
import { ERROR_CODES } from '@common/errors/error-codes';
import { hashPassword } from '@common/utils/hash.util';
import {
  buildUsernameBase,
  formatUsernameCandidate,
} from '@common/utils/username.util';
import { FilesService } from '@modules/files/services/files.service';
import { RoleEntity } from '@modules/rbac/entities/role.entity';
import { RolesRepository } from '@modules/rbac/repositories/roles.repository';
import { CreateUserInput, UpdateUserInput } from '../dto/users.schema';
import { UserEntity } from '../entities/user.entity';
import { UsersRepository } from '../repositories/users.repository';

@Injectable()
export class UsersService {
  constructor(
    private readonly usersRepo: UsersRepository,
    private readonly rolesRepo: RolesRepository,
    private readonly filesService: FilesService,
  ) {}

  async listUsers(query: PaginationQueryInput) {
    return this.usersRepo.paginate(query);
  }

  async getUserById(userId: string): Promise<UserEntity> {
    return this.usersRepo.findByIdOrThrow(userId);
  }

  async createUser(input: CreateUserInput): Promise<UserEntity> {
    const email = input.email.toLowerCase().trim();
    const existingEmail = await this.usersRepo.findByEmail(email);
    if (existingEmail) {
      throw DomainException.conflict(`Email "${email}" sudah terdaftar`);
    }

    const rawInput = input as CreateUserInput & {
      username?: string;
      phoneNumber?: string | null;
    };

    const username = rawInput.username
      ? rawInput.username.toLowerCase().trim()
      : await this.generateUniqueUsername(input.fullName, email);

    const existingUsername = await this.usersRepo.findByUsername(username);
    if (existingUsername) {
      throw DomainException.conflict(`Username "${username}" sudah digunakan`);
    }

    const role = await this.resolveAssignableRole(input.roleCode);

    return this.usersRepo.createAndSave({
      email,
      username,
      fullName: input.fullName.trim(),
      phoneNumber: rawInput.phoneNumber?.trim() ?? null,
      passwordHash: input.password ? hashPassword(input.password) : null,
      authProvider: input.password ? 'local' : 'google',
      ownerLabel: role.isSingleAccount ? (input.ownerLabel ?? null) : null,
      isActive: input.isActive ?? true,
      roleId: role.id,
      role,
    });
  }

  async updateUserAvatar(
    userId: string,
    newFileId: string,
  ): Promise<UserEntity> {
    const file = await this.filesService.getOwnedFileOrThrow(newFileId, userId);
    const user = await this.usersRepo.findByIdOrThrow(userId);
    const previousFileId = user.avatarFileId ?? null;

    const updatedUser = await this.usersRepo.updateAvatar(userId, {
      avatarUrl: file.url,
      avatarFileId: file.id,
    });

    if (previousFileId && previousFileId !== file.id) {
      await this.filesService.deleteFileIfOwned(previousFileId, userId);
    }

    return updatedUser;
  }

  async updateUser(
    userId: string,
    input: UpdateUserInput,
  ): Promise<UserEntity> {
    const user = await this.usersRepo.findByIdOrThrow(userId);

    if (input.fullName !== undefined) {
      user.fullName = input.fullName.trim();
    }

    if (input.isActive !== undefined) {
      user.isActive = input.isActive;
    }

    if (input.roleCode !== undefined) {
      const targetRole = await this.resolveAssignableRole(
        input.roleCode,
        user.roleId,
      );
      user.roleId = targetRole.id;
      user.role = targetRole;
    }

    if (input.ownerLabel !== undefined) {
      user.ownerLabel = input.ownerLabel;
    }

    return this.usersRepo.createAndSave(user);
  }

  async deleteUser(userId: string): Promise<{ deleted: true; id: string }> {
    const user = await this.usersRepo.findByIdOrThrow(userId);
    if (user.role?.isSingleAccount) {
      throw new DomainException({
        code: ERROR_CODES.FORBIDDEN,
        message: 'Akun dengan role akun tunggal tidak dapat dihapus',
        statusCode: HttpStatus.FORBIDDEN,
      });
    }

    await this.usersRepo.deleteById(user.id);
    return { deleted: true, id: user.id };
  }

  private async resolveAssignableRole(
    roleCode: string,
    currentRoleId?: string,
  ): Promise<RoleEntity> {
    const role = await this.rolesRepo.findByCode(roleCode);
    if (!role) {
      throw DomainException.notFound('Role', roleCode);
    }

    if (role.isSingleAccount && currentRoleId !== role.id) {
      const existingCount = await this.usersRepo.countByRoleId(role.id);
      if (existingCount > 0) {
        throw DomainException.conflict(
          `Role "${role.code}" hanya boleh dimiliki oleh satu akun`,
        );
      }
    }

    return role;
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
}