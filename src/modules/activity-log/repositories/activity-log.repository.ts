import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsWhere, Like, Repository } from 'typeorm';
import { PaginatedResult } from '@common/contracts/pagination.schema';
import { omitUndefined } from '@common/utils/object.util';
import { resolveSafeSort } from '@common/utils/query.util';
import { BaseTypeormRepository } from '@infrastructure/database/base.repository';
import { QueryActivityLogInput } from '../dto/query-activity-log.dto';
import { ActivityLogEntity } from '../entities/activity-log.entity';

const ALLOWED_SORT_FIELDS = [
  'createdAt',
  'action',
  'entityType',
  'severity',
] as const;

@Injectable()
export class ActivityLogRepository extends BaseTypeormRepository<ActivityLogEntity> {
  constructor(
    @InjectRepository(ActivityLogEntity)
    repo: Repository<ActivityLogEntity>,
  ) {
    super(repo, 'ActivityLog');
  }

  async findPaginated(
    query: QueryActivityLogInput,
  ): Promise<PaginatedResult<ActivityLogEntity>> {
    const baseWhere: FindOptionsWhere<ActivityLogEntity> = omitUndefined({
      entityType: query.entityType,
      entityId: query.entityId,
      action: query.action,
      severity: query.severity,
    });

    const where:
      | FindOptionsWhere<ActivityLogEntity>
      | FindOptionsWhere<ActivityLogEntity>[] = query.search
      ? [
          { ...baseWhere, summary: Like(`%${query.search}%`) },
          { ...baseWhere, entityId: Like(`%${query.search}%`) },
          { ...baseWhere, action: Like(`%${query.search}%`) },
        ]
      : baseWhere;

    const order = resolveSafeSort(
      query.sortBy,
      query.sortOrder,
      ALLOWED_SORT_FIELDS,
      'createdAt',
      'desc',
    );

    return this.paginate(query, { where, order });
  }
}
