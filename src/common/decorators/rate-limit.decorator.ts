import { SetMetadata } from '@nestjs/common';

export const RATE_LIMIT_KEY = 'rateLimitConfig';

export type RateLimitKeyStrategy = 'ip' | 'ip_and_email' | 'actor_or_ip';

export interface RateLimitOptions {
  limit: number;
  windowSeconds: number;
  keyBy?: RateLimitKeyStrategy;
}

export const RateLimit = (options: RateLimitOptions) =>
  SetMetadata(RATE_LIMIT_KEY, options);
