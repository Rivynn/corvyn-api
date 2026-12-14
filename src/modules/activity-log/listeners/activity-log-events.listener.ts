import { Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import * as eventBusPort from '@common/ports/event-bus.port';
import { ActivityLogService } from '../services/activity-log.service';
import { ActivityEventPayload } from '../types/activity-log.types';

export const ACTIVITY_EVENT_PATTERN = '*.activity';

@Injectable()
export class ActivityLogEventsListener {
  private readonly logger = new Logger(ActivityLogEventsListener.name);

  constructor(private readonly activityLogService: ActivityLogService) {}

  @OnEvent(ACTIVITY_EVENT_PATTERN)
  async handleActivityEvent(
    envelope: eventBusPort.DomainEventEnvelope<ActivityEventPayload>,
  ): Promise<void> {
    try {
      await this.activityLogService.record(envelope.payload, envelope.traceId);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unknown activity log error';
      this.logger.warn(
        `[${envelope.traceId}] Gagal mencatat activity log untuk event ${envelope.eventName}: ${message}`,
      );
    }
  }
}
