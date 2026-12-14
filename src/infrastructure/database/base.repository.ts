import {
  DeepPartial,
  EntityManager,
  EntityTarget,
  FindManyOptions,
  FindOptionsWhere,
  ObjectLiteral,
  Repository,
} from 'typeorm';
import {
  buildPaginationMeta,
  PaginatedResult,
  PaginationQueryInput,
} from '@common/contracts/pagination.schema';
import { DomainException } from '@common/errors/domain.exception';
import { TransactionContext } from '@common/ports/unit-of-work.port';

export abstract class BaseTypeormRepository<
  TEntity extends ObjectLiteral & { id: string },
> {
  protected constructor(
    protected readonly repository: Repository<TEntity>,
    protected readonly entityName: string,
  ) {}

  protected getRepo(tx?: TransactionContext): Repository<TEntity> {
    if (tx && tx.manager instanceof EntityManager) {
      return tx.manager.getRepository(
        this.repository.target as EntityTarget<TEntity>,
      );
    }
    return this.repository;
  }

  async findById(id: string, tx?: TransactionContext): Promise<TEntity | null> {
    return this.getRepo(tx).findOne({
      where: { id } as FindOptionsWhere<TEntity>,
    });
  }

  async findByIdOrThrow(id: string, tx?: TransactionContext): Promise<TEntity> {
    const entity = await this.findById(id, tx);
    if (!entity) {
      throw DomainException.notFound(this.entityName, id);
    }
    return entity;
  }

  async createAndSave(
    data: DeepPartial<TEntity>,
    tx?: TransactionContext,
  ): Promise<TEntity> {
    const repo = this.getRepo(tx);
    const entity = repo.create(data);
    return repo.save(entity);
  }

  async paginate(
    query: PaginationQueryInput,
    options: Omit<FindManyOptions<TEntity>, 'skip' | 'take'> = {},
    tx?: TransactionContext,
  ): Promise<PaginatedResult<TEntity>> {
    const repo = this.getRepo(tx);
    const skip = (query.page - 1) * query.limit;

    const [items, totalItems] = await repo.findAndCount({
      ...options,
      skip,
      take: query.limit,
    });

    return {
      items,
      pagination: buildPaginationMeta(query.page, query.limit, totalItems),
    };
  }

  async softDeleteById(id: string, tx?: TransactionContext): Promise<void> {
    await this.findByIdOrThrow(id, tx);
    await this.getRepo(tx).softDelete(id);
  }
  async deleteById(id: string): Promise<void> {
    const result = await this.repository.delete(id);
    if (!result.affected || result.affected < 1) {
      throw DomainException.notFound(this.entityName, id);
    }
  }
}
