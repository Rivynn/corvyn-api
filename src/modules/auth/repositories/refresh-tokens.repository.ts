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
}
