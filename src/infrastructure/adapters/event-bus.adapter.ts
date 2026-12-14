import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { requestContext } from '@common/context/request-context.storage';
import {
  DomainEventEnvelope,
  EventBusPort,
} from '@common/ports/event-bus.port';
import { generatePrefixedId } from '@common/utils/id.util';

@Injectable()
export class EventBusAdapter implements EventBusPort {
  constructor(private readonly eventEmitter: EventEmitter2) {}

  private buildEnvelope<TPayload extends object>(
    eventName: string,
    payload: TPayload,
  ): DomainEventEnvelope<TPayload> {
    return {
      eventId: generatePrefixedId('evt'),
      eventName,
      occurredAt: new Date().toISOString(),
      traceId: requestContext.getTraceId(),
      payload,
    };
  }

  emit<TPayload extends object>(eventName: string, payload: TPayload): void {
    this.eventEmitter.emit(eventName, this.buildEnvelope(eventName, payload));
  }

  async emitAsync<TPayload extends object>(
    eventName: string,
    payload: TPayload,
  ): Promise<void> {
    await this.eventEmitter.emitAsync(
      eventName,
      this.buildEnvelope(eventName, payload),
    );
  }
}
