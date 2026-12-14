import {
  CallHandler,
  ExecutionContext,
  HttpStatus,
  Inject,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Observable, of } from 'rxjs';
import { tap } from 'rxjs/operators';
import { IDEMPOTENT_TTL_KEY } from '../decorators/idempotent.decorator';
import { DomainException } from '../errors/domain.exception';
import { ERROR_CODES } from '../errors/error-codes';
import * as cachePort from '../ports/cache.port';
import { hashSha256 } from '../utils/hash.util';

interface IdempotentRequest {
  method: string;
  originalUrl: string;
  headers: Record<string, string | string[] | undefined>;
  body?: unknown;
}

interface StoredIdempotentRecord {
  status: 'IN_PROGRESS' | 'COMPLETED';
  payloadHash: string;
  response?: unknown;
}

@Injectable()
export class IdempotencyInterceptor implements NestInterceptor {
  constructor(
    private readonly reflector: Reflector,
    @Inject(cachePort.CACHE_PORT) private readonly cache: cachePort.CachePort,
  ) {}

  async intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Promise<Observable<unknown>> {
    const ttlSeconds = this.reflector.getAllAndOverride<number>(
      IDEMPOTENT_TTL_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!ttlSeconds) {
      return next.handle();
    }

    const request = context.switchToHttp().getRequest<IdempotentRequest>();
    const rawKey = request.headers['idempotency-key'];
    const idempotencyKey = Array.isArray(rawKey)
      ? rawKey[0]?.trim()
      : rawKey?.trim();

    if (!idempotencyKey) {
      return next.handle();
    }

    const payloadHash = hashSha256(
      JSON.stringify({
        method: request.method,
        url: request.originalUrl,
        body: request.body ?? null,
      }),
    );
    const cacheKey = `idemp:${idempotencyKey}`;

    const existing = await this.cache.get<StoredIdempotentRecord>(cacheKey);
    if (existing) {
      if (existing.payloadHash !== payloadHash) {
        throw new DomainException({
          code: ERROR_CODES.IDEMPOTENCY_CONFLICT,
          message:
            'Idempotency-Key sudah digunakan dengan payload request yang berbeda',
          statusCode: HttpStatus.CONFLICT,
        });
      }

      if (existing.status === 'IN_PROGRESS') {
        throw new DomainException({
          code: ERROR_CODES.IDEMPOTENCY_CONFLICT,
          message: 'Request dengan Idempotency-Key ini sedang diproses',
          statusCode: HttpStatus.CONFLICT,
        });
      }

      return of(existing.response);
    }

    await this.cache.set<StoredIdempotentRecord>(
      cacheKey,
      { status: 'IN_PROGRESS', payloadHash },
      60,
    );

    return next.handle().pipe(
      tap({
        next: (response) => {
          void this.cache.set<StoredIdempotentRecord>(
            cacheKey,
            { status: 'COMPLETED', payloadHash, response },
            ttlSeconds,
          );
        },
        error: () => {
          void this.cache.del(cacheKey);
        },
      }),
    );
  }
}
