import { Injectable } from '@nestjs/common';
// @ts-ignore
import { InjectRepository } from '@nestjs/typeorm';
// @ts-ignore
import { Repository } from 'typeorm';
// @ts-ignore
import {
  PaginatedResult,
  PaginationQueryInput,
} from '@common/contracts/pagination.schema';
// @ts-ignore
import { BaseTypeormRepository } from '@infrastructure/database/base.repository';
// @ts-ignore
import { PasswordHistoryEntity } from '../entities/password-history.entity';

// @ts-ignore

@Injectable()
// @ts-ignore
export class PasswordHistoriesRepository extends BaseTypeormRepository<PasswordHistoryEntity> {
  constructor(
    @InjectRepository(PasswordHistoryEntity)
    repo: Repository<PasswordHistoryEntity>,
  ) {
    super(repo, 'PasswordHistory');
  }

  async findRecentByUserId(
    userId: string,
    limit = 5,
  ): Promise<PasswordHistoryEntity[]> {
    return this.repository.find({
      where: { userId },
      order: { createdAt: 'DESC' },
      take: limit,
    });
  }

  async paginateByUserId(
    userId: string,
    query: PaginationQueryInput,
  ): Promise<PaginatedResult<PasswordHistoryEntity>> {
    return this.paginate(query, {
      where: { userId },
      order: { createdAt: 'DESC' },
    });
  }
}
