import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsWhere, Repository } from 'typeorm';
import {
  PaginatedResult,
  PaginationQueryInput,
} from '@common/contracts/pagination.schema';
import { omitUndefined } from '@common/utils/object.util';
import { BaseTypeormRepository } from '@infrastructure/database/base.repository';
import {
  LoginAttemptEntity,
  LoginAttemptStatus,
  LoginMethodType,
} from '../entities/login-attempt.entity';

export interface LoginAttemptFilter {
  userId?: string;
  email?: string;
  status?: LoginAttemptStatus;
  method?: LoginMethodType;
}

@Injectable()
export class LoginAttemptsRepository extends BaseTypeormRepository<LoginAttemptEntity> {
  constructor(
    @InjectRepository(LoginAttemptEntity)
    repo: Repository<LoginAttemptEntity>,
  ) {
    super(repo, 'LoginAttempt');
  }

  async paginateAttempts(
    query: PaginationQueryInput,
    filter: LoginAttemptFilter = {},
  ): Promise<PaginatedResult<LoginAttemptEntity>> {
    const normalizedEmail = filter.email?.toLowerCase().trim() || undefined;

    const where: FindOptionsWhere<LoginAttemptEntity> = omitUndefined({
      userId: filter.userId,
      email: normalizedEmail,
      status: filter.status,
      method: filter.method,
    });

    return this.paginate(query, {
      where,
      order: { createdAt: 'DESC' },
    });
  }
}
