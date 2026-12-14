import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import {
  TransactionContext,
  UnitOfWorkPort,
} from '@common/ports/unit-of-work.port';

@Injectable()
export class TypeormUnitOfWorkAdapter implements UnitOfWorkPort {
  constructor(private readonly dataSource: DataSource) {}

  async runInTransaction<TResult>(
    work: (tx: TransactionContext) => Promise<TResult>,
  ): Promise<TResult> {
    return this.dataSource.transaction(async (manager) => {
      return work({ manager });
    });
  }
}
