import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BaseTypeormRepository } from '@infrastructure/database/base.repository';
import { AppConfigEntity } from '../entities/app-config.entity';

@Injectable()
export class AppConfigRepository extends BaseTypeormRepository<AppConfigEntity> {
  constructor(
    @InjectRepository(AppConfigEntity)
    repo: Repository<AppConfigEntity>,
  ) {
    super(repo, 'AppConfig');
  }

  async findPrimary(): Promise<AppConfigEntity | null> {
    return this.repository.findOne({
      where: { configKey: 'primary' },
    });
  }
}