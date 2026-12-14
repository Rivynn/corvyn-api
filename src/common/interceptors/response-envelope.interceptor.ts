import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
  StreamableFile,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { requestContext } from '../context/request-context.storage';
import { ApiSuccessEnvelope } from '../contracts/api-response.type';
import { PaginatedResult } from '../contracts/pagination.schema';
import { SKIP_ENVELOPE_KEY } from '../decorators/skip-envelope.decorator';

interface EnvelopeRequest {
  traceId?: string;
  requestId?: string;
  startTimeMs?: number;
}

interface EnvelopeResponse {
  statusCode?: number;
}

function isPaginatedResult<T>(value: unknown): value is PaginatedResult<T> {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const record = value as Record<string, unknown>;
  return Array.isArray(record.items) && typeof record.pagination === 'object';
}

@Injectable()
export class ResponseEnvelopeInterceptor
  implements NestInterceptor<unknown, unknown>
{
  constructor(private readonly reflector: Reflector) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const skipEnvelope = this.reflector.getAllAndOverride<boolean>(
      SKIP_ENVELOPE_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (skipEnvelope) {
      return next.handle();
    }

    const http = context.switchToHttp();
    const request = http.getRequest<EnvelopeRequest>();
    const response = http.getResponse<EnvelopeResponse>();

    return next.handle().pipe(
      map(
        (
          payload,
        ):
          | ApiSuccessEnvelope<unknown>
          | StreamableFile
          | Buffer
          | Uint8Array => {
          if (
            payload instanceof StreamableFile ||
            Buffer.isBuffer(payload) ||
            payload instanceof Uint8Array
          ) {
            return payload;
          }

          const now = Date.now();
          const store = requestContext.getStore();
          const startTimeMs = request.startTimeMs ?? store?.startTimeMs;
          const durationMs =
            typeof startTimeMs === 'number'
              ? Math.max(0, now - startTimeMs)
              : 0;

          const paginated = isPaginatedResult(payload);
          const data = paginated ? payload.items : (payload ?? null);
          const pagination = paginated ? payload.pagination : undefined;
          const statusCode = response.statusCode ?? 200;

          return {
            success: true,
            data,
            meta: {
              statusCode,
              timestamp: new Date(now).toISOString(),
              version: 'v1',
              ...(pagination ? { pagination } : {}),
            },
            trace: {
              traceId: request.traceId ?? store?.traceId ?? 'trc_unknown',
              requestId: request.requestId ?? store?.requestId ?? 'req_unknown',
              durationMs,
            },
          };
        },
      ),
    );
  }
}