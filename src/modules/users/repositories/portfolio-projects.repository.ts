import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, SelectQueryBuilder } from 'typeorm';
import { PaginatedResult } from '@common/contracts/pagination.schema';
import { DomainException } from '@common/errors/domain.exception';
import {
  applyAllowedSort,
  applySearchQuery,
  paginateQueryBuilder,
} from '@common/utils/query.util';
import { BaseTypeormRepository } from '@infrastructure/database/base.repository';
import { ListPortfolioQueryInput } from '../dto/portfolio.schema';
import { PortfolioProjectEntity } from '../entities/portfolio-project.entity';

@Injectable()
export class PortfolioProjectsRepository extends BaseTypeormRepository<PortfolioProjectEntity> {
  constructor(
    @InjectRepository(PortfolioProjectEntity)
    repo: Repository<PortfolioProjectEntity>,
  ) {
    super(repo, 'PortfolioProject');
  }

  private createDetailQueryBuilder(): SelectQueryBuilder<PortfolioProjectEntity> {
    return this.repository
      .createQueryBuilder('project')
      .leftJoinAndSelect('project.owner', 'owner')
      .leftJoinAndSelect('project.members', 'members')
      .leftJoinAndSelect('members.user', 'memberUser');
  }

  async findByIdWithDetails(
    id: string,
  ): Promise<PortfolioProjectEntity | null> {
    return this.createDetailQueryBuilder()
      .where('project.id = :id', { id })
      .orderBy('members.displayOrder', 'ASC')
      .getOne();
  }

  async findByIdWithDetailsOrThrow(
    id: string,
  ): Promise<PortfolioProjectEntity> {
    const project = await this.findByIdWithDetails(id);
    if (!project) {
      throw DomainException.notFound(this.entityName, id);
    }
    return project;
  }

  async findPublishedBySlug(
    slug: string,
  ): Promise<PortfolioProjectEntity | null> {
    return this.createDetailQueryBuilder()
      .where('project.slug = :slug', { slug })
      .andWhere('project.isPublished = :isPublished', { isPublished: true })
      .orderBy('members.displayOrder', 'ASC')
      .getOne();
  }

  async findBySlug(slug: string): Promise<PortfolioProjectEntity | null> {
    return this.repository.findOne({ where: { slug } });
  }

  async paginateProjects(
    query: ListPortfolioQueryInput,
    options: { publishedOnly: boolean },
  ): Promise<PaginatedResult<PortfolioProjectEntity>> {
    const qb = this.createDetailQueryBuilder();

    if (options.publishedOnly) {
      qb.andWhere('project.isPublished = :isPublished', { isPublished: true });
    }

    if (query.category?.trim()) {
      qb.andWhere('LOWER(project.category) = LOWER(:category)', {
        category: query.category.trim(),
      });
    }

    if (typeof query.isTeamProject === 'boolean') {
      qb.andWhere('project.isTeamProject = :isTeamProject', {
        isTeamProject: query.isTeamProject,
      });
    }

    if (typeof query.isFeatured === 'boolean') {
      qb.andWhere('project.isFeatured = :isFeatured', {
        isFeatured: query.isFeatured,
      });
    }

    if (query.userId) {
      qb.andWhere(
        '(project.ownerUserId = :userId OR EXISTS (SELECT 1 FROM portfolio_project_members ppm WHERE ppm.project_id = project.id AND ppm.user_id = :userId))',
        { userId: query.userId },
      );
    }

    applySearchQuery(qb, query.search, [
      'project.title',
      'project.summary',
      'project.category',
    ]);

    applyAllowedSort(
      qb,
      query.sortBy,
      query.sortOrder,
      {
        displayOrder: 'project.displayOrder',
        createdAt: 'project.createdAt',
        updatedAt: 'project.updatedAt',
        title: 'project.title',
        startedAt: 'project.startedAt',
      },
      'project.displayOrder',
      'asc',
    );

    qb.addOrderBy('project.createdAt', 'DESC');

    return paginateQueryBuilder(qb, query);
  }
}
