// src/modules/cms/cms.module.ts
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CmsController } from './controllers/cms.controller';
import { CmsSectionEntity } from './entities/cms-section.entity';
import { CmsSectionsRepository } from './repositories/cms-sections.repository';
import { CmsService } from './services/cms.service';

@Module({
  imports: [TypeOrmModule.forFeature([CmsSectionEntity])],
  controllers: [CmsController],
  providers: [CmsSectionsRepository, CmsService],
  exports: [CmsService, CmsSectionsRepository],
})
export class CmsModule {}