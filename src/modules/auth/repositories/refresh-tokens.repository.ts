import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { BaseTypeormRepository } from '@infrastructure/database/base.repository';
import { RefreshTokenEntity } from '../entities/refresh-token.entity';

@Injectable()
export class RefreshTokensRepository extends BaseTypeormRepository<RefreshTokenEntity> {
  constructor(
    @InjectRepository(RefreshTokenEntity)
    repo: Repository<RefreshTokenEntity>,
  ) {
    super(repo, 'RefreshToken');
  }

  async findValidByHash(tokenHash: string): Promise<RefreshTokenEntity | null> {
    return this.repository.findOne({
      where: { tokenHash },
      relations: {
        user: {
          role: {
            permissions: true,
          },
        },
      },
    });
  }
  async revokeAllActiveForUser(userId: string): Promise<void> {
    await this.repository.update(
      { userId, revokedAt: IsNull() },
      { revokedAt: new Date() },
    );
  }

  async findActiveByUserId(userId: string): Promise<RefreshTokenEntity[]> {
    return this.repository
      .createQueryBuilder('rt')
      .where('rt.userId = :userId', { userId })
      .andWhere('rt.revokedAt IS NULL')
      .andWhere('rt.expiresAt > :now', { now: new Date() })
      .orderBy('rt.createdAt', 'DESC')
      .getMany();
  }

  async findByIdAndUserId(
    sessionId: string,
    userId: string,
  ): Promise<RefreshTokenEntity | null> {
    return this.repository.findOne({
      where: { id: sessionId, userId },
    });
  }

  async revokeAllByUserId(userId: string): Promise<number> {
    const result = await this.repository
      .createQueryBuilder()
      .update(RefreshTokenEntity)
      .set({ revokedAt: new Date() })
      .where('user_id = :userId', { userId })
      .andWhere('revoked_at IS NULL')
      .execute();

    return result.affected ?? 0;
  }

  async revokeById(sessionId: string): Promise<void> {
    await this.repository.update(
      { id: sessionId },
      { revokedAt: new Date() },
    );
  }
  async findActiveSessions(filter: {
    userId?: string;
  }): Promise<RefreshTokenEntity[]> {
    const qb = this.repository
      .createQueryBuilder('rt')
      .innerJoinAndSelect('rt.user', 'user')
      .leftJoinAndSelect('user.role', 'role')
      .where('rt.revokedAt IS NULL')
      .andWhere('rt.expiresAt > :now', { now: new Date() });

    if (filter.userId) {
      qb.andWhere('rt.userId = :userId', { userId: filter.userId });
    }

    return qb
      .orderBy('rt.lastUsedAt', 'DESC')
      .addOrderBy('rt.createdAt', 'DESC')
      .getMany();
  }

  async findByIdWithUser(sessionId: string): Promise<RefreshTokenEntity | null> {
    return this.repository.findOne({
      where: { id: sessionId },
      relations: {
        user: {
          role: true,
        },
      },
    });
  }

}
