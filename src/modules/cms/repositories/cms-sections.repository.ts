// src/modules/cms/repositories/cms-sections.repository.ts
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BaseTypeormRepository } from '@infrastructure/database/base.repository';
import { CmsSectionEntity } from '../entities/cms-section.entity';

@Injectable()
export class CmsSectionsRepository extends BaseTypeormRepository<CmsSectionEntity> {
  constructor(
    @InjectRepository(CmsSectionEntity)
    repo: Repository<CmsSectionEntity>,
  ) {
    super(repo, 'CmsSection');
  }

  async findBySlug(slug: string): Promise<CmsSectionEntity | null> {
    return this.repository.findOne({ where: { slug } });
  }

  async findAllOrdered(publishedOnly = false): Promise<CmsSectionEntity[]> {
    const qb = this.repository.createQueryBuilder('cms');
    if (publishedOnly) {
      qb.where('cms.isPublished = :isPublished', { isPublished: true });
    }
    return qb
      .orderBy('cms.displayOrder', 'ASC')
      .addOrderBy('cms.createdAt', 'ASC')
      .getMany();
  }
}