import * as crypto from 'node:crypto';
import { createId } from '@paralleldrive/cuid2';
import { EntityManager } from 'typeorm';
import { CryptoFileAdapter } from '@infrastructure/adapters/crypto-file.adapter';
import {
  StorageAdapter,
  StorageBucketKind,
} from '@infrastructure/adapters/storage.adapter';
import { StoredFileEntity } from '@modules/files/entities/stored-file.entity';
import { FileVisibility } from '@modules/files/types/file.types';
import { UserEntity } from '@modules/users/entities/user.entity';

const TINY_PNG_BUFFER = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
);

function generateCuid(prefix?: string): string {
  const id = createId();
  return prefix ? `${prefix}_${id}` : id;
}

function resolveOwnerFolderKey(user: UserEntity): string {
  const candidate = (user as UserEntity & { publicId?: string | null })
    .publicId;
  if (
    candidate &&
    typeof candidate === 'string' &&
    candidate.trim().length > 0
  ) {
    return candidate.trim().replace(/[^a-zA-Z0-9_-]/g, '');
  }
  return generateCuid('u');
}

interface DummyFilePreset {
  purpose: string;
  folder: string;
  prefix: string;
  ext: string;
  mimeType: string;
  visibility: FileVisibility;
  buildContent: (index: number, fileCode: string) => Buffer;
}

const PURPOSE_PRESETS: DummyFilePreset[] = [
  {
    purpose: 'avatar',
    folder: 'avatars',
    prefix: 'av',
    ext: '.png',
    mimeType: 'image/png',
    visibility: 'PUBLIC',
    buildContent: () => TINY_PNG_BUFFER,
  },
  {
    purpose: 'catalog',
    folder: 'catalogs',
    prefix: 'cat',
    ext: '.png',
    mimeType: 'image/png',
    visibility: 'PUBLIC',
    buildContent: () => TINY_PNG_BUFFER,
  },
  {
    purpose: 'notification',
    folder: 'notifications',
    prefix: 'ntf',
    ext: '.png',
    mimeType: 'image/png',
    visibility: 'PUBLIC',
    buildContent: () => TINY_PNG_BUFFER,
  },
  {
    purpose: 'document',
    folder: 'general',
    prefix: 'fl',
    ext: '.txt',
    mimeType: 'text/plain',
    visibility: 'PRIVATE',
    buildContent: (index, fileCode) =>
      Buffer.from(
        `Dummy private file #${index + 1} (${fileCode}) - isinya bebas buat testing storage.\n`,
        'utf8',
      ),
  },
  {
    purpose: 'secret',
    folder: 'general',
    prefix: 'enc',
    ext: '.txt',
    mimeType: 'text/plain',
    visibility: 'ENCRYPTED',
    buildContent: (index, fileCode) =>
      Buffer.from(
        `Dummy encrypted payload #${index + 1} (${fileCode}) untuk testing dekripsi.\n`,
        'utf8',
      ),
  },
];

function visibilityToBucket(visibility: FileVisibility): StorageBucketKind {
  if (visibility === 'PUBLIC') return 'public';
  if (visibility === 'ENCRYPTED') return 'encrypted';
  return 'private';
}

function encryptWithFallbackKey(plainBuffer: Buffer): {
  ciphertext: Buffer;
  ivHex: string;
  authTagHex: string;
} {
  const rawKey =
    process.env.FILE_ENCRYPTION_KEY ||
    crypto.createHash('sha256').update('corvyn-dev-fallback-key').digest();
  const key = Buffer.isBuffer(rawKey)
    ? rawKey
    : crypto.createHash('sha256').update(String(rawKey)).digest();

  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(plainBuffer), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return {
    ciphertext: encrypted,
    ivHex: iv.toString('hex'),
    authTagHex: authTag.toString('hex'),
  };
}

export async function seedDummyFiles(
  manager: EntityManager,
  users: UserEntity[],
  options?: {
    count?: number;
    writePhysicalFiles?: boolean;
    storageAdapter?: StorageAdapter;
    cryptoAdapter?: CryptoFileAdapter;
  },
): Promise<StoredFileEntity[]> {
  if (users.length === 0) {
    console.log('[dummy-file] Dilewati: daftar users kosong.');
    return [];
  }

  const count = options?.count ?? 25;
  const shouldWriteFiles = options?.writePhysicalFiles ?? true;
  const adapter = shouldWriteFiles
    ? (options?.storageAdapter ?? new StorageAdapter())
    : undefined;

  console.log(
    `[dummy-file] Mulai seed ${count} file dummy (writePhysicalFiles=${shouldWriteFiles}, STORAGE_LOCAL_DIR=${process.env.STORAGE_LOCAL_DIR ?? 'storage (default)'})`,
  );

  const repo = manager.getRepository(StoredFileEntity);
  const entitiesToSave: StoredFileEntity[] = [];
  let writtenCount = 0;

  for (let i = 0; i < count; i++) {
    const owner = users[i % users.length];
    const ownerFolder = resolveOwnerFolderKey(owner);
    const preset = PURPOSE_PRESETS[i % PURPOSE_PRESETS.length];
    const fileCode = generateCuid(preset.prefix);
    const storageKey = `${ownerFolder}/${preset.folder}/${fileCode}${preset.ext}`;
    const bucket = visibilityToBucket(preset.visibility);
    const plainBuffer = preset.buildContent(i, fileCode);

    let bufferToSave = plainBuffer;
    let ivHex: string | null = null;
    let authTagHex: string | null = null;

    if (preset.visibility === 'ENCRYPTED') {
      const encrypted = options?.cryptoAdapter
        ? options.cryptoAdapter.encryptBuffer(plainBuffer)
        : encryptWithFallbackKey(plainBuffer);
      bufferToSave = encrypted.ciphertext;
      ivHex = encrypted.ivHex;
      authTagHex = encrypted.authTagHex;
    }

    if (adapter) {
      const physicalPath = await adapter.saveBuffer(
        bucket,
        storageKey,
        bufferToSave,
      );
      writtenCount++;
      if (i === 0 || i === count - 1) {
        console.log(
          `[dummy-file] [${i + 1}/${count}] (${bucket}) -> ${physicalPath}`,
        );
      }
    }

    entitiesToSave.push(
      repo.create({
        ownerId: owner.id,
        publicId: fileCode,
        visibility: preset.visibility,
        purpose: preset.purpose,
        originalName: `dummy-${preset.purpose}-${i + 1}${preset.ext}`,
        storageKey,
        mimeType: preset.mimeType,
        sizeBytes: plainBuffer.byteLength,
        ivHex,
        authTagHex,
      }),
    );
  }

  const saved: StoredFileEntity[] = [];
  const chunkSize = 50;
  for (let i = 0; i < entitiesToSave.length; i += chunkSize) {
    const batch = entitiesToSave.slice(i, i + chunkSize);
    const res = await repo.save(batch);
    saved.push(...res);
  }

  console.log(
    `[dummy-file] Selesai: ${saved.length} record tersimpan di DB, ${writtenCount} file fisik ditulis ke storage.`,
  );

  return saved;
}
