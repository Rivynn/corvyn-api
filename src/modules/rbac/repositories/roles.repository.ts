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
    return this.repository.findOne({
      where: { code: code.toLowerCase().trim() },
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
