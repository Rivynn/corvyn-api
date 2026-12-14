import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { ZodError } from 'zod';
import { requestContext } from '../context/request-context.storage';
import {
  ApiErrorBody,
  ApiErrorDetail,
  ApiErrorEnvelope,
} from '../contracts/api-response.type';
import { DomainException } from '../errors/domain.exception';

interface ExceptionRequest {
  method?: string;
  url?: string;
  traceId?: string;
  requestId?: string;
  startTimeMs?: number;
}

interface ExceptionResponse {
  status(code: number): void;
  setHeader(name: string, value: string): void;
  json(body: ApiErrorEnvelope): void;
}

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const request = ctx.getRequest<ExceptionRequest>();
    const response = ctx.getResponse<ExceptionResponse>();

    const now = Date.now();
    const store = requestContext.getStore();
    const traceId = request.traceId ?? store?.traceId ?? 'trc_unknown';
    const requestId = request.requestId ?? store?.requestId ?? 'req_unknown';
    const startTimeMs = request.startTimeMs ?? store?.startTimeMs;
    const durationMs =
      typeof startTimeMs === 'number' ? Math.max(0, now - startTimeMs) : 0;

    let statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
    let errorBody: ApiErrorBody = {
      code: 'INTERNAL_SERVER_ERROR',
      message: 'Terjadi kesalahan internal pada server',
    };

    if (exception instanceof DomainException) {
      statusCode = exception.statusCode;
      errorBody = {
        code: exception.code,
        message: exception.message,
        ...(exception.details ? { details: exception.details } : {}),
      };
    } else if (exception instanceof ZodError) {
      statusCode = HttpStatus.BAD_REQUEST;
      const details: ApiErrorDetail[] = exception.issues.map((issue) => ({
        path: issue.path.join('.') || undefined,
        message: issue.message,
        code: issue.code,
      }));
      errorBody = {
        code: 'VALIDATION_ERROR',
        message: 'Validasi input gagal',
        details,
      };
    } else if (exception instanceof HttpException) {
      statusCode = exception.getStatus();
      const rawResponse = exception.getResponse();

      if (typeof rawResponse === 'string') {
        errorBody = {
          code: HttpStatus[statusCode] ?? 'HTTP_ERROR',
          message: rawResponse,
        };
      } else if (typeof rawResponse === 'object' && rawResponse !== null) {
        const resObj = rawResponse as Record<string, unknown>;
        const rawMsg = resObj.message;
        const message = Array.isArray(rawMsg)
          ? rawMsg.join(', ')
          : typeof rawMsg === 'string'
            ? rawMsg
            : exception.message;

        errorBody = {
          code:
            typeof resObj.code === 'string'
              ? resObj.code
              : (HttpStatus[statusCode] ?? 'HTTP_ERROR'),
          message,
        };
      }
    } else {
      const errMessage =
        exception instanceof Error ? exception.message : 'Unknown error';
      const errStack = exception instanceof Error ? exception.stack : undefined;
      this.logger.error(
        `[${traceId}] Unhandled error on ${request.method ?? ''} ${request.url ?? ''}: ${errMessage}`,
        errStack,
      );
    }

    response.status(statusCode);
    response.setHeader('X-Trace-Id', traceId);
    response.setHeader('X-Request-Id', requestId);
    response.json({
      success: false,
      error: errorBody,
      meta: {
        statusCode,
        timestamp: new Date(now).toISOString(),
        version: 'v1',
      },
      trace: {
        traceId,
        requestId,
        durationMs,
      },
    });
  }
}
