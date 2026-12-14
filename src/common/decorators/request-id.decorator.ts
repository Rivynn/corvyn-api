// src/common/decorators/request-id.decorator.ts
import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { requestContext } from '../context/request-context.storage';

export const RequestId = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): string => {
    const request = ctx.switchToHttp().getRequest<{ requestId?: string }>();
    return request.requestId ?? requestContext.getRequestId();
  },
);
