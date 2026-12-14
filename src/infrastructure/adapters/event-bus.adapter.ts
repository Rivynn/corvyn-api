// src/infrastructure/adapters/event-bus.adapter.ts
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { requestContext } from '@common/context/request-context.storage';

export interface DomainEventEnvelope<TPayload extends object> {
  eventName: string;
  occurredAt: string;
  traceId: string;
  payload: TPayload;
}

@Injectable()
export class EventBusAdapter {
  constructor(private readonly eventEmitter: EventEmitter2) {}

  emit<TPayload extends object>(eventName: string, payload: TPayload): void {
    const event: DomainEventEnvelope<TPayload> = {
      eventName,
      occurredAt: new Date().toISOString(),
      traceId: requestContext.getTraceId(),
      payload,
    };
    this.eventEmitter.emit(eventName, event);
  }
}
