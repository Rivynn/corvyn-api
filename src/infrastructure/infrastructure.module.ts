// src/infrastructure/infrastructure.module.ts
import { Global, Module } from '@nestjs/common';
import { EventBusAdapter } from './adapters/event-bus.adapter';
import { TokenCookieAdapter } from './adapters/token-cookie.adapter';
import { DatabaseModule } from './database/database.module';
import { HealthModule } from './health/health.module';
import { LoggerModule } from './logger/logger.module';

@Global()
@Module({
  imports: [LoggerModule, DatabaseModule, HealthModule],
  providers: [EventBusAdapter, TokenCookieAdapter],
  exports: [
    LoggerModule,
    DatabaseModule,
    HealthModule,
    EventBusAdapter,
    TokenCookieAdapter,
  ],
})
export class InfrastructureModule {}
