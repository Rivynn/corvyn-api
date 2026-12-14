import { DomainException } from '../errors/domain.exception';

export type TransitionMap<TState extends string> = Readonly<
  Record<TState, readonly TState[]>
>;

export class StateMachine<TState extends string> {
  constructor(
    private readonly entityName: string,
    private readonly transitions: TransitionMap<TState>,
  ) {}

  canTransition(from: TState, to: TState): boolean {
    const allowed = this.transitions[from] ?? [];
    return allowed.includes(to);
  }

  assertTransition(from: TState, to: TState): void {
    if (!this.canTransition(from, to)) {
      throw DomainException.invalidTransition(from, to, this.entityName);
    }
  }

  getNextStates(from: TState): readonly TState[] {
    return this.transitions[from] ?? [];
  }
}
