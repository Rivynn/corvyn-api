import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { BaseTypeormRepository } from '@infrastructure/database/base.repository';
import { PermissionEntity } from '../entities/permission.entity';

@Injectable()
export class PermissionsRepository extends BaseTypeormRepository<PermissionEntity> {
  constructor(
    @InjectRepository(PermissionEntity)
    repo: Repository<PermissionEntity>,
  ) {
    super(repo, 'Permission');
  }

  async findByCodes(codes: string[]): Promise<PermissionEntity[]> {
    const normalized = Array.from(
      new Set(codes.map((c) => c.trim()).filter(Boolean)),
    );
    if (normalized.length === 0) {
      return [];
    }
    return this.repository.find({
      where: { code: In(normalized) },
    });
  }

  async findAllOrdered(): Promise<PermissionEntity[]> {
    return this.repository.find({
      order: { module: 'ASC', code: 'ASC' },
    });
  }
}