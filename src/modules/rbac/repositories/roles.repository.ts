import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BaseTypeormRepository } from '@infrastructure/database/base.repository';
import { RoleEntity } from '../entities/role.entity';

@Injectable()
export class RolesRepository extends BaseTypeormRepository<RoleEntity> {
  constructor(
    @InjectRepository(RoleEntity)
    repo: Repository<RoleEntity>,
  ) {
    super(repo, 'Role');
  }

  async findByCode(code: string): Promise<RoleEntity | null> {
    const normalizedCode = code.toLowerCase().trim();
    if (!normalizedCode) {
      return null;
    }
    return this.repository.findOne({
      where: { code: normalizedCode },
      relations: {
        permissions: true,
      },
    });
  }

  async findAllOrdered(): Promise<RoleEntity[]> {
    return this.repository.find({
      relations: {
        permissions: true,
      },
      order: { createdAt: 'ASC' },
    });
  }
}