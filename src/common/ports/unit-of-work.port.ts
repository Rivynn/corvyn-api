export const UNIT_OF_WORK_PORT = Symbol('UNIT_OF_WORK_PORT');

export interface TransactionContext {
  readonly manager: unknown;
}

export interface UnitOfWorkPort {
  runInTransaction<TResult>(
    work: (tx: TransactionContext) => Promise<TResult>,
  ): Promise<TResult>;
}
