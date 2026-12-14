import { AsyncLocalStorage } from 'node:async_hooks';

export interface RequestTraceContext {
  traceId: string;
  requestId: string;
  startTimeMs: number;
  clientType?: string;
}

class RequestContextManager {
  private readonly storage = new AsyncLocalStorage<RequestTraceContext>();

  run<T>(context: RequestTraceContext, callback: () => T): T {
    return this.storage.run(context, callback);
  }

  getStore(): RequestTraceContext | undefined {
    return this.storage.getStore();
  }

  getTraceId(): string {
    return this.storage.getStore()?.traceId ?? 'trc_system';
  }

  getRequestId(): string {
    return this.storage.getStore()?.requestId ?? 'req_system';
  }
}

export const requestContext = new RequestContextManager();
