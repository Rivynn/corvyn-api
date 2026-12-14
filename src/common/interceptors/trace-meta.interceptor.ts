import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { requestContext } from '../context/request-context.storage';
import { generatePrefixedId } from '../utils/id.util';

interface TraceableRequest {
  headers: Record<string, string | string[] | undefined>;
  traceId?: string;
  requestId?: string;
  startTimeMs?: number;
}

interface TraceableResponse {
  setHeader(name: string, value: string): void;
}

function readHeader(
  headers: Record<string, string | string[] | undefined>,
  name: string,
): string | undefined {
  const value = headers[name];
  if (Array.isArray(value)) {
    return value[0]?.trim() || undefined;
  }
  return value?.trim() || undefined;
}

@Injectable()
export class TraceMetaInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const http = context.switchToHttp();
    const request = http.getRequest<TraceableRequest>();
    const response = http.getResponse<TraceableResponse>();

    const incomingTrace = readHeader(request.headers, 'x-trace-id');
    const incomingReq = readHeader(request.headers, 'x-request-id');
    const clientType = readHeader(request.headers, 'x-client-type');

    const traceId = incomingTrace ?? incomingReq ?? generatePrefixedId('trc');
    const requestId = incomingReq ?? generatePrefixedId('req');
    const startTimeMs = Date.now();

    request.traceId = traceId;
    request.requestId = requestId;
    request.startTimeMs = startTimeMs;

    response.setHeader('X-Trace-Id', traceId);
    response.setHeader('X-Request-Id', requestId);

    return new Observable((subscriber) => {
      requestContext.run(
        { traceId, requestId, startTimeMs, clientType },
        () => {
          next.handle().subscribe({
            next: (val) => subscriber.next(val),
            error: (err) => subscriber.error(err),
            complete: () => subscriber.complete(),
          });
        },
      );
    });
  }
}
