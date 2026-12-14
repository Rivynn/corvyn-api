// src/modules/files/files.module.ts
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CryptoFileAdapter } from '@infrastructure/adapters/crypto-file.adapter';
import { StorageAdapter } from '@infrastructure/adapters/storage.adapter';
import { FilesController } from './controllers/files.controller';
import { StoredFileEntity } from './entities/stored-file.entity';
import { FilesRepository } from './repositories/files.repository';
import { FilesService } from './services/files.service';

@Module({
  imports: [TypeOrmModule.forFeature([StoredFileEntity])],
  controllers: [FilesController],
  providers: [
    StorageAdapter,
    CryptoFileAdapter,
    FilesRepository,
    FilesService,
  ],
  exports: [FilesService, FilesRepository],
})
export class FilesModule {}