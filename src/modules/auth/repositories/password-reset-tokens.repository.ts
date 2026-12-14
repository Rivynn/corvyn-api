import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { BaseTypeormRepository } from '@infrastructure/database/base.repository';
import { PasswordResetTokenEntity } from '../entities/password-reset-token.entity';

@Injectable()
export class PasswordResetTokensRepository extends BaseTypeormRepository<PasswordResetTokenEntity> {
  constructor(
    @InjectRepository(PasswordResetTokenEntity)
    repo: Repository<PasswordResetTokenEntity>,
  ) {
    super(repo, 'PasswordResetToken');
  }

  async findByTokenHash(
    tokenHash: string,
  ): Promise<PasswordResetTokenEntity | null> {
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

  async invalidateActiveTokensForUser(userId: string): Promise<void> {
    await this.repository.update(
      { userId, usedAt: IsNull() },
      { usedAt: new Date() },
    );
  }
}
