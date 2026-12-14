// src/common/decorators/current-actor.decorator.ts
import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { ActiveActor } from '@common/contracts/actor.type';

export const CurrentActor = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): ActiveActor | undefined => {
    const request = ctx.switchToHttp().getRequest<{ user?: ActiveActor }>();
    return request.user;
  },
);
