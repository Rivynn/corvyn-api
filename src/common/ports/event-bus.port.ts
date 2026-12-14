export const EVENT_BUS_PORT = Symbol('EVENT_BUS_PORT');

export interface DomainEventEnvelope<TPayload extends object = object> {
  eventId: string;
  eventName: string;
  occurredAt: string;
  traceId: string;
  payload: TPayload;
}

export interface EventBusPort {
  emit<TPayload extends object>(eventName: string, payload: TPayload): void;
  emitAsync<TPayload extends object>(
    eventName: string,
    payload: TPayload,
  ): Promise<void>;
}
