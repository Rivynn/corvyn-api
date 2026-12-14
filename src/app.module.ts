import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { JwtModule } from '@nestjs/jwt';
import { createObserveModule } from '@nestjs/observe';
import { ScheduleModule } from '@nestjs/schedule';
import { GlobalExceptionFilter } from '@common/filters/global-exception.filter';
import { JwtAuthGuard } from '@common/guards/jwt-auth.guard';
import { IdempotencyInterceptor } from '@common/interceptors/idempotency.interceptor';
import { ResponseEnvelopeInterceptor } from '@common/interceptors/response-envelope.interceptor';
import { TraceMetaInterceptor } from '@common/interceptors/trace-meta.interceptor';
import { validateEnv } from '@config/env.schema';
import { InfrastructureModule } from '@infrastructure/infrastructure.module';
import { ActivityLogModule } from '@modules/activity-log/activity-log.module';
import { AuthModule } from '@modules/auth/auth.module';
import { FilesModule } from '@modules/files/files.module';
import { NotificationsModule } from '@modules/notifications/notifications.module';
import { RbacModule } from '@modules/rbac/rbac.module';
import { UsersModule } from '@modules/users/users.module';
import appConfig from './config/app.config';
import authConfig from './config/auth.config';
import databaseConfig from './config/database.config';
import { CmsModule } from '@modules/cms/cms.module';
import { AppConfigModule } from '@modules/app-config/app-config.module';

export const { ObserveModule, ObserveInstrument } = createObserveModule();

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [appConfig, authConfig, databaseConfig],
      validate: validateEnv,
    }),
    JwtModule.register({}),
    ScheduleModule.forRoot(),
    EventEmitterModule.forRoot({
      wildcard: true,
      delimiter: '.',
    }),
    ObserveModule.forRoot({
      appKey: process.env.OBSERVE_APP_KEY ?? 'YOUR_APP_KEY',
      appSecret: process.env.OBSERVE_APP_SECRET ?? 'YOUR_APP_SECRET',
      serviceId: process.env.OBSERVE_SERVICE_ID ?? 'corvyn-api',
    }),
    InfrastructureModule,
    ActivityLogModule,
    RbacModule,
    FilesModule,
    UsersModule,
    NotificationsModule,
    AuthModule,
    CmsModule,
    AppConfigModule
  ],
  providers: [
    {
      provide: APP_INTERCEPTOR,
      useClass: TraceMetaInterceptor,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: IdempotencyInterceptor,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: ResponseEnvelopeInterceptor,
    },
    {
      provide: APP_FILTER,
      useClass: GlobalExceptionFilter,
    },
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
  ],
})
export class AppModule {}