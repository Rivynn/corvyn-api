import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DomainException } from '@common/errors/domain.exception';
import { BaseTypeormRepository } from '@infrastructure/database/base.repository';
import { StoredFileEntity } from '../entities/stored-file.entity';

@Injectable()
export class FilesRepository extends BaseTypeormRepository<StoredFileEntity> {
  constructor(
    @InjectRepository(StoredFileEntity)
    repo: Repository<StoredFileEntity>,
  ) {
    super(repo, 'StoredFile');
  }

  async findByPublicId(publicId: string): Promise<StoredFileEntity | null> {
    return this.repository.findOne({ where: { publicId } });
  }

  async findByStorageKey(storageKey: string): Promise<StoredFileEntity | null> {
    return this.repository.findOne({ where: { storageKey } });
  }

  async findByIdOrThrow(id: string): Promise<StoredFileEntity> {
    const file = await this.repository.findOne({ where: { id } });
    if (!file) {
      throw DomainException.notFound(this.entityName, id);
    }
    return file;
  }
}
