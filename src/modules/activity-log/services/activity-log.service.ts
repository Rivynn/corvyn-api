import { Injectable } from '@nestjs/common';
import { requestContext } from '@common/context/request-context.storage';
import { PaginatedResult } from '@common/contracts/pagination.schema';
import { ActivityLogResponseDto } from '../dto/activity-log-response.dto';
import { QueryActivityLogInput } from '../dto/query-activity-log.dto';
import {
  RecordActivityInput,
  RecordActivitySchema,
} from '../dto/record-activity.dto';
import { ActivityLogEntity } from '../entities/activity-log.entity';
import { ActivityLogRepository } from '../repositories/activity-log.repository';
import { ActivityEventPayload } from '@modules/activity-log/types/activity-log.types';

@Injectable()
export class ActivityLogService {
  constructor(private readonly repository: ActivityLogRepository) {}

  async record(
    input: ActivityEventPayload,
    traceId?: string,
  ): Promise<ActivityLogResponseDto> {
    const parsed = RecordActivitySchema.parse(input);
    const resolvedTraceId = traceId ?? requestContext.getTraceId();

    const saved = await this.repository.createAndSave({
      ...parsed,
      severity: parsed.severity ?? 'info',
      traceId: resolvedTraceId,
      metadata: parsed.metadata ?? null,
    });

    return this.toResponse(saved);
  }

  async list(
    query: QueryActivityLogInput,
  ): Promise<PaginatedResult<ActivityLogResponseDto>> {
    const result = await this.repository.findPaginated(query);
    return {
      items: result.items.map((item) => this.toResponse(item)),
      pagination: result.pagination,
    };
  }

  private toResponse(entity: ActivityLogEntity): ActivityLogResponseDto {
    return {
      id: entity.id,
      action: entity.action,
      entityType: entity.entityType,
      entityId: entity.entityId,
      summary: entity.summary,
      severity: entity.severity,
      traceId: entity.traceId,
      actorId: entity.actorId ?? null,
      actorRole: entity.actorRole ?? null,
      actorLabel: entity.actorLabel ?? null,
      metadata: entity.metadata ?? null,
      createdAt: entity.createdAt,
    };
  }
}
