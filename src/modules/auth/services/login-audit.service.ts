import { Injectable } from '@nestjs/common';
import { requestContext } from '@common/context/request-context.storage';
import { PaginationQueryInput } from '@common/contracts/pagination.schema';
import {
  LoginAttemptStatus,
  LoginMethodType,
} from '../entities/login-attempt.entity';
import {
  LoginAttemptFilter,
  LoginAttemptsRepository,
} from '../repositories/login-attempts.repository';

export interface RecordLoginAttemptInput {
  userId?: string | null;
  email: string;
  method: LoginMethodType;
  status: LoginAttemptStatus;
  failureReason?: string | null;
  ipAddress?: string | null;
  userAgent?: string | null;
  clientType?: string | null;
}

@Injectable()
export class LoginAuditService {
  constructor(private readonly loginAttemptsRepo: LoginAttemptsRepository) {}

  async recordAttempt(input: RecordLoginAttemptInput): Promise<void> {
    await this.loginAttemptsRepo.createAndSave({
      userId: input.userId ?? null,
      email: input.email.toLowerCase().trim(),
      method: input.method,
      status: input.status,
      failureReason: input.failureReason ?? null,
      ipAddress: input.ipAddress ?? null,
      userAgent: input.userAgent ? input.userAgent.slice(0, 255) : null,
      clientType: input.clientType ?? null,
      traceId: requestContext.getTraceId(),
    });
  }

  async listAttempts(
    query: PaginationQueryInput,
    filter: LoginAttemptFilter = {},
  ) {
    return this.loginAttemptsRepo.paginateAttempts(query, filter);
  }
}
