import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { RoleEntity } from '@modules/rbac/entities/role.entity';
import { UserEntity } from '@modules/users/entities/user.entity';
import { NotificationTargetSpec } from '../types/notification.types';

@Injectable()
export class NotificationTargetResolver {
  constructor(
    @InjectRepository(UserEntity)
    private readonly usersRepo: Repository<UserEntity>,
    @InjectRepository(RoleEntity)
    private readonly rolesRepo: Repository<RoleEntity>,
  ) {}

  async resolveUserIds(spec: NotificationTargetSpec): Promise<string[]> {
    const collected = new Set<string>();

    if (spec.broadcastAll) {
      const activeUsers = await this.usersRepo.find({
        where: { isActive: true },
        select: { id: true },
      });
      for (const u of activeUsers) {
        collected.add(u.id);
      }
    }

    if (spec.userIds && spec.userIds.length > 0) {
      const matched = await this.usersRepo.find({
        where: { id: In(spec.userIds), isActive: true },
        select: { id: true },
      });
      for (const u of matched) {
        collected.add(u.id);
      }
    }

    if (spec.roleCodes && spec.roleCodes.length > 0) {
      const byRole = await this.usersRepo
        .createQueryBuilder('user')
        .innerJoin('user.role', 'role')
        .where('user.isActive = :isActive', { isActive: true })
        .andWhere('role.code IN (:...roleCodes)', {
          roleCodes: spec.roleCodes,
        })
        .select(['user.id'])
        .getMany();

      for (const u of byRole) {
        collected.add(u.id);
      }
    }

    if (spec.permissionCodes && spec.permissionCodes.length > 0) {
      const rolesWithPerm = await this.rolesRepo
        .createQueryBuilder('role')
        .innerJoin('role.permissions', 'perm')
        .where('perm.code IN (:...permCodes)', {
          permCodes: spec.permissionCodes,
        })
        .select(['role.id'])
        .getMany();

      const roleIds = rolesWithPerm.map((r) => r.id);
      if (roleIds.length > 0) {
        const byFeature = await this.usersRepo.find({
          where: { roleId: In(roleIds), isActive: true },
          select: { id: true },
        });
        for (const u of byFeature) {
          collected.add(u.id);
        }
      }
    }

    if (spec.excludeUserIds && spec.excludeUserIds.length > 0) {
      for (const excludedId of spec.excludeUserIds) {
        collected.delete(excludedId);
      }
    }

    return Array.from(collected);
  }
}