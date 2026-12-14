import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { requestContext } from '../context/request-context.storage';

export const TraceId = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): string => {
    const request = ctx.switchToHttp().getRequest<{ traceId?: string }>();
    return request.traceId ?? requestContext.getTraceId();
  },
);
