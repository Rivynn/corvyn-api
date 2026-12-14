// src/modules/activity-log/controllers/activity-log.controller.ts
import { Body, Controller, Get, HttpStatus, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { ApiEnvelopeResponse } from '@common/decorators/api-standard-responses.decorator';
import { Public } from '@common/decorators/public.decorator';
import { TraceId } from '@common/decorators/trace-id.decorator';
import { ZodValidationPipe } from '@common/pipes/zod-validation.pipe';
import { SWAGGER_TAGS } from '@config/swagger.config';
import { ActivityLogResponseDto } from '../dto/activity-log-response.dto';
import * as queryActivityLogDto from '../dto/query-activity-log.dto';
import * as recordActivityDto from '../dto/record-activity.dto';
import { ActivityLogService } from '../services/activity-log.service';

@ApiTags(SWAGGER_TAGS.DEV)
@Controller('activity-logs')
export class ActivityLogController {
  constructor(private readonly activityLogService: ActivityLogService) {}

  @Get()
  @Public()
  @ApiEnvelopeResponse({
    description: 'Daftar riwayat aktivitas sistem dengan pagination dan filter',
    model: ActivityLogResponseDto,
    isArray: true,
    isPublic: true,
  })
  async list(
    @Query(new ZodValidationPipe(queryActivityLogDto.QueryActivityLogSchema))
    query: queryActivityLogDto.QueryActivityLogInput,
  ) {
    return this.activityLogService.list(query);
  }

  @Post()
  @Public()
  @ApiEnvelopeResponse({
    status: HttpStatus.CREATED,
    description: 'Mencatat entri activity log baru',
    model: ActivityLogResponseDto,
    isPublic: true,
  })
  async create(
    @Body(new ZodValidationPipe(recordActivityDto.RecordActivitySchema))
    body: recordActivityDto.RecordActivityInput,
    @TraceId() traceId: string,
  ): Promise<ActivityLogResponseDto> {
    return this.activityLogService.record(body, traceId);
  }
}
