import { SetMetadata } from '@nestjs/common';

export const IDEMPOTENT_TTL_KEY = 'idempotentTtlSeconds';
export const Idempotent = (ttlSeconds = 300) =>
  SetMetadata(IDEMPOTENT_TTL_KEY, ttlSeconds);
