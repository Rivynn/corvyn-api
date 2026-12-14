import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, SelectQueryBuilder } from 'typeorm';
import {
  PaginatedResult,
  PaginationQueryInput,
} from '@common/contracts/pagination.schema';
import { paginateQueryBuilder } from '@common/utils/query.util';
import { BaseTypeormRepository } from '@infrastructure/database/base.repository';
import { UserEntity } from '../entities/user.entity';

@Injectable()
export class UsersRepository extends BaseTypeormRepository<UserEntity> {
  constructor(
    @InjectRepository(UserEntity)
    repo: Repository<UserEntity>,
  ) {
    super(repo, 'User');
  }

  private createUserWithRoleQuery(): SelectQueryBuilder<UserEntity> {
    return this.repository
      .createQueryBuilder('user')
      .leftJoinAndSelect('user.role', 'role')
      .leftJoinAndSelect('role.permissions', 'permissions');
  }

  async findByIdWithRole(id: string): Promise<UserEntity | null> {
    return this.createUserWithRoleQuery()
      .where('user.id = :id', { id })
      .getOne();
  }

  async findByPublicId(publicId: string): Promise<UserEntity | null> {
    const normalized = publicId.trim();
    if (!normalized) {
      return null;
    }

    return this.createUserWithRoleQuery()
      .where('user.publicId = :publicId', { publicId: normalized })
      .getOne();
  }

  async findPublicIdByUserId(userId: string): Promise<string | null> {
    const row = await this.repository
      .createQueryBuilder('user')
      .select('user.publicId', 'publicId')
      .where('user.id = :userId', { userId })
      .getRawOne<{ publicId: string | null }>();

    return row?.publicId ?? null;
  }

  async findByEmail(email: string): Promise<UserEntity | null> {
    const normalizedEmail = email.toLowerCase().trim();
    return this.createUserWithRoleQuery()
      .where('LOWER(user.email) = LOWER(:email)', { email: normalizedEmail })
      .getOne();
  }

  async findByUsername(username: string): Promise<UserEntity | null> {
    const normalized = username.toLowerCase().trim();
    return this.createUserWithRoleQuery()
      .where('LOWER(user.username) = LOWER(:username)', {
        username: normalized,
      })
      .getOne();
  }

  async findByIdentifierWithPassword(
    identifier: string,
  ): Promise<UserEntity | null> {
    const normalized = identifier.toLowerCase().trim();
    return this.createUserWithRoleQuery()
      .addSelect('user.passwordHash')
      .where(
        '(LOWER(user.email) = LOWER(:identifier) OR LOWER(user.username) = LOWER(:identifier))',
        { identifier: normalized },
      )
      .getOne();
  }

  async existsByUsername(username: string): Promise<boolean> {
    const count = await this.repository
      .createQueryBuilder('user')
      .where('LOWER(user.username) = LOWER(:username)', {
        username: username.toLowerCase().trim(),
      })
      .getCount();
    return count > 0;
  }

  async findByGoogleSub(googleSub: string): Promise<UserEntity | null> {
    return this.createUserWithRoleQuery()
      .where('user.googleSub = :googleSub', { googleSub })
      .getOne();
  }

  async findByEmailWithPassword(email: string): Promise<UserEntity | null> {
    const normalizedEmail = email.toLowerCase().trim();
    return this.createUserWithRoleQuery()
      .addSelect('user.passwordHash')
      .where('LOWER(user.email) = LOWER(:email)', { email: normalizedEmail })
      .getOne();
  }

  async findByIdWithPassword(id: string): Promise<UserEntity | null> {
    return this.createUserWithRoleQuery()
      .addSelect('user.passwordHash')
      .where('user.id = :id', { id })
      .getOne();
  }

  async countByRoleId(roleId: string): Promise<number> {
    return this.repository.count({ where: { roleId } });
  }

  async updateAvatar(
    userId: string,
    payload: { avatarUrl: string | null; avatarFileId: string | null },
  ): Promise<UserEntity> {
    const user = await this.findByIdOrThrow(userId);
    user.avatarUrl = payload.avatarUrl;
    user.avatarFileId = payload.avatarFileId;
    return this.createAndSave(user);
  }

  async listWithRole(
    query: PaginationQueryInput,
  ): Promise<PaginatedResult<UserEntity>> {
    const qb = this.createUserWithRoleQuery();

    if (query.search?.trim()) {
      const term = `%${query.search.trim().toLowerCase()}%`;
      qb.andWhere(
        '(LOWER(user.email) LIKE :term OR LOWER(user.fullName) LIKE :term OR LOWER(role.code) LIKE :term)',
        { term },
      );
    }

    const allowedSortFields: Record<string, string> = {
      createdAt: 'user.createdAt',
      updatedAt: 'user.updatedAt',
      email: 'user.email',
      fullName: 'user.fullName',
    };

    const sortColumn =
      (query.sortBy && allowedSortFields[query.sortBy]) || 'user.createdAt';
    const direction = query.sortOrder === 'asc' ? 'ASC' : 'DESC';
    qb.orderBy(sortColumn, direction);

    return paginateQueryBuilder(qb, query);
  }
}
