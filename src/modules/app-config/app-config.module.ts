// src/modules/app-config/app-config.module.ts
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppConfigController } from './controllers/app-config.controller';
import { AppConfigEntity } from './entities/app-config.entity';
import { AppConfigRepository } from './repositories/app-config.repository';
import { AppConfigService } from './services/app-config.service';

@Module({
  imports: [TypeOrmModule.forFeature([AppConfigEntity])],
  controllers: [AppConfigController],
  providers: [AppConfigRepository, AppConfigService],
  exports: [AppConfigService, AppConfigRepository],
})
export class AppConfigModule {}