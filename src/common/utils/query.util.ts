import { ObjectLiteral, SelectQueryBuilder } from 'typeorm';
import {
  buildPaginationMeta,
  PaginatedResult,
  PaginationQueryInput,
} from '@common/contracts/pagination.schema';

export type SortDirection = 'ASC' | 'DESC';

export function resolveSafeSort<
  TEntity extends Record<string, unknown>,
  TAllowedKey extends string & keyof TEntity = string & keyof TEntity,
>(
  requestedField: string | undefined,
  requestedOrder: 'asc' | 'desc' | undefined,
  allowedFields: readonly TAllowedKey[],
  fallbackField: TAllowedKey,
  fallbackOrder: 'asc' | 'desc' = 'desc',
): Record<string, SortDirection> {
  const field =
    requestedField &&
    (allowedFields as readonly string[]).includes(requestedField)
      ? requestedField
      : fallbackField;

  const direction: SortDirection =
    (requestedOrder ?? fallbackOrder).toUpperCase() === 'ASC' ? 'ASC' : 'DESC';

  return { [field]: direction };
}

export function normalizeSortDirection(
  order: 'asc' | 'desc' | undefined,
  fallback: 'asc' | 'desc' = 'desc',
): SortDirection {
  return (order ?? fallback).toUpperCase() === 'ASC' ? 'ASC' : 'DESC';
}

export function escapeLikePattern(value: string): string {
  return value.replace(/[\\%_]/g, (char) => `\\${char}`);
}

export function toContainsLikePattern(value: string): string {
  return `%${escapeLikePattern(value.trim().toLowerCase())}%`;
}

export function applySearchQuery<T extends ObjectLiteral>(
  qb: SelectQueryBuilder<T>,
  search: string | undefined,
  columns: readonly string[],
  paramName = 'searchPattern',
): SelectQueryBuilder<T> {
  const trimmed = search?.trim();
  if (!trimmed || columns.length === 0) {
    return qb;
  }

  const pattern = toContainsLikePattern(trimmed);
  const clauses = columns.map(
    (col, idx) => `LOWER(${col}) LIKE :${paramName}_${idx}`,
  );
  const params = columns.reduce<Record<string, string>>((acc, _, idx) => {
    acc[`${paramName}_${idx}`] = pattern;
    return acc;
  }, {});

  return qb.andWhere(`(${clauses.join(' OR ')})`, params);
}

export function applyAllowedSort<T extends ObjectLiteral>(
  qb: SelectQueryBuilder<T>,
  sortBy: string | undefined,
  sortOrder: 'asc' | 'desc' | undefined,
  columnMap: Record<string, string>,
  fallbackColumn: string,
  fallbackOrder: 'asc' | 'desc' = 'desc',
): SelectQueryBuilder<T> {
  const targetColumn =
    sortBy && Object.prototype.hasOwnProperty.call(columnMap, sortBy)
      ? columnMap[sortBy]
      : fallbackColumn;
  const direction = normalizeSortDirection(sortOrder, fallbackOrder);

  return qb.orderBy(targetColumn, direction);
}

export async function paginateQueryBuilder<T extends ObjectLiteral>(
  qb: SelectQueryBuilder<T>,
  query: PaginationQueryInput,
): Promise<PaginatedResult<T>> {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));
  const offset = (page - 1) * limit;

  const [items, totalItems] = await qb
    .clone()
    .skip(offset)
    .take(limit)
    .getManyAndCount();

  return {
    items,
    pagination: buildPaginationMeta(page, limit, totalItems),
  };
}
