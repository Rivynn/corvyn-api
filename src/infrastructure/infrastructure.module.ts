import { Global, Module } from '@nestjs/common';
import { CACHE_PORT } from '@common/ports/cache.port';
import { EVENT_BUS_PORT } from '@common/ports/event-bus.port';
import { UNIT_OF_WORK_PORT } from '@common/ports/unit-of-work.port';
import { EventBusAdapter } from './adapters/event-bus.adapter';
import { InMemoryCacheAdapter } from './adapters/in-memory-cache.adapter';
import { TokenCookieAdapter } from './adapters/token-cookie.adapter';
import { DatabaseModule } from './database/database.module';
import { TypeormUnitOfWorkAdapter } from './database/typeorm-unit-of-work.adapter';
import { HealthModule } from './health/health.module';
import { LoggerModule } from './logger/logger.module';
import { MonitoringModule } from '@infrastructure/monitoring/monitoring.module';
import { SystemMetricsService } from '@infrastructure/monitoring/system-metrics.service';

@Global()
@Module({
  imports: [LoggerModule, DatabaseModule, HealthModule, MonitoringModule],
  providers: [
    EventBusAdapter,
    TokenCookieAdapter,
    InMemoryCacheAdapter,
    TypeormUnitOfWorkAdapter,
    SystemMetricsService,
    {
      provide: EVENT_BUS_PORT,
      useExisting: EventBusAdapter,
    },
    {
      provide: CACHE_PORT,
      useExisting: InMemoryCacheAdapter,
    },
    {
      provide: UNIT_OF_WORK_PORT,
      useExisting: TypeormUnitOfWorkAdapter,
    },
  ],
  exports: [
    LoggerModule,
    DatabaseModule,
    HealthModule,
    MonitoringModule,
    EventBusAdapter,
    TokenCookieAdapter,
    InMemoryCacheAdapter,
    TypeormUnitOfWorkAdapter,
    EVENT_BUS_PORT,
    CACHE_PORT,
    UNIT_OF_WORK_PORT,
  ],
})
export class InfrastructureModule {}
