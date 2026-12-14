import {
  CanActivate,
  ExecutionContext,
  HttpStatus,
  Inject,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ActiveActor } from '@common/contracts/actor.type';
import {
  RATE_LIMIT_KEY,
  RateLimitOptions,
} from '@common/decorators/rate-limit.decorator';
import { DomainException } from '@common/errors/domain.exception';
import { ERROR_CODES } from '@common/errors/error-codes';
import * as cachePort from '@common/ports/cache.port';

interface RateLimitRequest {
  ip?: string;
  headers: Record<string, string | string[] | undefined>;
  body?: Record<string, unknown>;
  user?: ActiveActor;
  route?: { path?: string };
  originalUrl?: string;
}

interface RateLimitResponse {
  setHeader(name: string, value: string | number): void;
}

interface RateLimitCounter {
  count: number;
  resetAtMs: number;
}

function resolveClientIp(req: RateLimitRequest): string {
  const xff = req.headers['x-forwarded-for'];
  if (typeof xff === 'string' && xff.trim()) {
    return xff.split(',')[0]?.trim() ?? 'unknown-ip';
  }
  if (Array.isArray(xff) && xff[0]?.trim()) {
    return xff[0].split(',')[0]?.trim() ?? 'unknown-ip';
  }
  return req.ip || 'unknown-ip';
}

function resolveEmailFromBody(body: unknown): string {
  if (typeof body !== 'object' || body === null) {
    return '';
  }
  const email = (body as Record<string, unknown>).email;
  return typeof email === 'string' ? email.trim().toLowerCase() : '';
}

@Injectable()
export class RateLimitGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    @Inject(cachePort.CACHE_PORT) private readonly cache: cachePort.CachePort,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const options = this.reflector.getAllAndOverride<RateLimitOptions>(
      RATE_LIMIT_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!options) {
      return true;
    }

    const http = context.switchToHttp();
    const request = http.getRequest<RateLimitRequest>();
    const response = http.getResponse<RateLimitResponse>();

    const ip = resolveClientIp(request);
    const scopePath =
      request.route?.path ?? request.originalUrl?.split('?')[0] ?? 'global';
    const strategy = options.keyBy ?? 'ip';

    let subjectKey = ip;
    if (strategy === 'ip_and_email') {
      const email = resolveEmailFromBody(request.body);
      subjectKey = email ? `${ip}:${email}` : ip;
    } else if (strategy === 'actor_or_ip') {
      subjectKey = request.user?.userId ? `usr:${request.user.userId}` : ip;
    }

    const cacheKey = `rl:${scopePath}:${subjectKey}`;
    const now = Date.now();
    const current = await this.cache.get<RateLimitCounter>(cacheKey);

    let entry: RateLimitCounter;
    if (!current || now >= current.resetAtMs) {
      entry = {
        count: 1,
        resetAtMs: now + options.windowSeconds * 1000,
      };
    } else {
      entry = {
        count: current.count + 1,
        resetAtMs: current.resetAtMs,
      };
    }

    const remainingTtlSeconds = Math.max(
      1,
      Math.ceil((entry.resetAtMs - now) / 1000),
    );
    await this.cache.set<RateLimitCounter>(
      cacheKey,
      entry,
      remainingTtlSeconds,
    );

    const remaining = Math.max(0, options.limit - entry.count);
    response.setHeader('X-RateLimit-Limit', options.limit);
    response.setHeader('X-RateLimit-Remaining', remaining);

    if (entry.count > options.limit) {
      response.setHeader('Retry-After', remainingTtlSeconds);
      throw new DomainException({
        code: ERROR_CODES.RATE_LIMITED,
        message: `Terlalu banyak percobaan request. Coba lagi dalam ${remainingTtlSeconds} detik.`,
        statusCode: HttpStatus.TOO_MANY_REQUESTS,
      });
    }

    return true;
  }
}
