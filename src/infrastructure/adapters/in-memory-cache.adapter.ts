import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { CachePort } from '@common/ports/cache.port';

interface CacheEntry {
  value: unknown;
  expiresAt: number | null;
}

@Injectable()
export class InMemoryCacheAdapter implements CachePort, OnModuleDestroy {
  private readonly store = new Map<string, CacheEntry>();
  private readonly cleanupTimer: NodeJS.Timeout;

  constructor() {
    this.cleanupTimer = setInterval(() => this.sweepExpired(), 60_000);
    this.cleanupTimer.unref();
  }

  async get<T>(key: string): Promise<T | null> {
    const entry = this.store.get(key);
    if (!entry) {
      return null;
    }

    if (entry.expiresAt !== null && Date.now() >= entry.expiresAt) {
      this.store.delete(key);
      return null;
    }

    return entry.value as T;
  }

  async set<T>(key: string, value: T, ttlSeconds?: number): Promise<void> {
    const expiresAt =
      typeof ttlSeconds === 'number' && ttlSeconds > 0
        ? Date.now() + ttlSeconds * 1000
        : null;

    this.store.set(key, { value, expiresAt });
  }

  async del(key: string): Promise<void> {
    this.store.delete(key);
  }

  async delByPrefix(prefix: string): Promise<void> {
    for (const key of this.store.keys()) {
      if (key.startsWith(prefix)) {
        this.store.delete(key);
      }
    }
  }

  onModuleDestroy(): void {
    clearInterval(this.cleanupTimer);
    this.store.clear();
  }

  private sweepExpired(): void {
    const now = Date.now();
    for (const [key, entry] of this.store.entries()) {
      if (entry.expiresAt !== null && now >= entry.expiresAt) {
        this.store.delete(key);
      }
    }
  }
}
