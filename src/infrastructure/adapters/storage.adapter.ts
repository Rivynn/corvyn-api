import { Injectable } from '@nestjs/common';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';

export type StorageBucketKind = 'public' | 'private' | 'encrypted';

@Injectable()
export class StorageAdapter {
  private readonly baseDir = path.resolve(
    process.env.STORAGE_LOCAL_DIR ?? 'storage',
  );

  resolvePhysicalPath(bucket: StorageBucketKind, storageKey: string): string {
    const safeKey = storageKey.replace(/^\/+/, '');
    const fullPath = path.resolve(this.baseDir, bucket, safeKey);
    const allowedRoot = path.resolve(this.baseDir, bucket);

    if (!fullPath.startsWith(allowedRoot + path.sep) && fullPath !== allowedRoot) {
      throw new Error('Invalid storage key path traversal');
    }

    return fullPath;
  }

  async saveBuffer(
    bucket: StorageBucketKind,
    storageKey: string,
    buffer: Buffer,
  ): Promise<string> {
    const fullPath = this.resolvePhysicalPath(bucket, storageKey);
    await fs.mkdir(path.dirname(fullPath), { recursive: true });
    await fs.writeFile(fullPath, buffer);
    return fullPath;
  }

  async readBuffer(
    bucket: StorageBucketKind,
    storageKey: string,
  ): Promise<Buffer> {
    const fullPath = this.resolvePhysicalPath(bucket, storageKey);
    return fs.readFile(fullPath);
  }

  async deleteIfExists(
    bucket: StorageBucketKind,
    storageKey: string,
  ): Promise<void> {
    const fullPath = this.resolvePhysicalPath(bucket, storageKey);
    try {
      await fs.unlink(fullPath);
    } catch (error: unknown) {
      const code = (error as { code?: string })?.code;
      if (code !== 'ENOENT') {
        throw error;
      }
    }
  }
}