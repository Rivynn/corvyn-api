// src/modules/activity-log/activity-log.module.ts
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ActivityLogController } from './controllers/activity-log.controller';
import { ActivityLogEntity } from './entities/activity-log.entity';
import { ActivityLogEventsListener } from './listeners/activity-log-events.listener';
import { ActivityLogRepository } from './repositories/activity-log.repository';
import { ActivityLogService } from './services/activity-log.service';

@Module({
  imports: [TypeOrmModule.forFeature([ActivityLogEntity])],
  controllers: [ActivityLogController],
  providers: [
    ActivityLogRepository,
    ActivityLogService,
    ActivityLogEventsListener,
  ],
  exports: [ActivityLogService],
})
export class ActivityLogModule {}
