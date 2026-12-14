import { HttpStatus, Inject, Injectable } from '@nestjs/common';
import * as config from '@nestjs/config';
import { createId } from '@paralleldrive/cuid2';
import * as path from 'node:path';
import { ActiveActor } from '@common/contracts/actor.type';
import { DomainException } from '@common/errors/domain.exception';
import { ERROR_CODES } from '@common/errors/error-codes';
import appConfig from '@config/app.config';
import { CryptoFileAdapter } from '@infrastructure/adapters/crypto-file.adapter';
import {
  StorageAdapter,
  StorageBucketKind,
} from '@infrastructure/adapters/storage.adapter';
import { FileResponseDto } from '../dto/file-response.dto';
import { StoredFileEntity } from '../entities/stored-file.entity';
import { FilesRepository } from '../repositories/files.repository';
import {
  DecryptedFileStream,
  FileVisibility,
  UploadFileCommand,
} from '../types/file.types';

const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);

const ALLOWED_DOC_MIMES = new Set([
  ...ALLOWED_IMAGE_MIMES,
  'application/pdf',
  'text/plain',
]);

const PURPOSE_FOLDER_MAP: Record<string, { folder: string; prefix: string }> = {
  avatar: { folder: 'avatars', prefix: 'av' },
  catalog: { folder: 'catalogs', prefix: 'cat' },
  notification: { folder: 'notifications', prefix: 'ntf' },
};

type CommandWithOwnerPublicId = UploadFileCommand & {
  ownerPublicId?: string | null;
};

type FileWithOwnerPublicId = StoredFileEntity & {
  owner?: { publicId?: string | null } | null;
  ownerPublicId?: string | null;
};

@Injectable()
export class FilesService {
  private readonly apiPrefix: string;

  constructor(
    private readonly filesRepo: FilesRepository,
    private readonly storageAdapter: StorageAdapter,
    private readonly cryptoAdapter: CryptoFileAdapter,
    @Inject(appConfig.KEY)
    private readonly appCfg: config.ConfigType<typeof appConfig>,
  ) {
    this.apiPrefix = (this.appCfg.apiPrefix || 'api/v1').replace(
      /^\/+|\/+$/g,
      '',
    );
  }

  buildAccessUrl(
    file: Pick<StoredFileEntity, 'id' | 'visibility' | 'publicId'>,
  ): string {
    if (file.visibility === 'PUBLIC') {
      return `/${this.apiPrefix}/files/public/${file.publicId}`;
    }
    return `/${this.apiPrefix}/files/${file.id}/content`;
  }

  toResponseDto(file: StoredFileEntity): FileResponseDto {
    return {
      id: file.id,
      publicId: file.publicId,
      ownerId: file.ownerId,
      visibility: file.visibility,
      purpose: file.purpose ?? null,
      originalName: file.originalName,
      mimeType: file.mimeType,
      sizeBytes: Number(file.sizeBytes),
      url: this.buildAccessUrl(file),
      createdAt: file.createdAt,
    };
  }

  async uploadFile(cmd: CommandWithOwnerPublicId): Promise<FileResponseDto> {
    this.validateFile(cmd);

    const ext = this.resolveExtension(cmd.originalName, cmd.mimeType);
    const { folder, prefix } = this.resolvePurposeGroup(cmd.purpose);
    const publicId = this.generateCuidId(prefix);
    const bucket = this.visibilityToBucket(cmd.visibility);
    const ownerFolder = await this.resolveOwnerFolderFromCommand(cmd);

    const storageKey = `${ownerFolder}/${folder}/${publicId}${ext}`;

    let ivHex: string | null = null;
    let authTagHex: string | null = null;
    let payloadBuffer = cmd.buffer;

    if (cmd.visibility === 'ENCRYPTED') {
      const encrypted = this.cryptoAdapter.encryptBuffer(cmd.buffer);
      payloadBuffer = encrypted.ciphertext;
      ivHex = encrypted.ivHex;
      authTagHex = encrypted.authTagHex;
    }

    await this.storageAdapter.saveBuffer(bucket, storageKey, payloadBuffer);

    const saved = await this.filesRepo.createAndSave({
      ownerId: cmd.ownerId,
      publicId,
      visibility: cmd.visibility,
      purpose: cmd.purpose ?? null,
      originalName: cmd.originalName,
      storageKey,
      mimeType: cmd.mimeType,
      sizeBytes: cmd.sizeBytes,
      ivHex,
      authTagHex,
    });

    return this.toResponseDto(saved);
  }

  async getMetadata(
    fileId: string,
    actor: ActiveActor,
  ): Promise<FileResponseDto> {
    const file = await this.filesRepo.findByIdOrThrow(fileId);
    this.assertCanReadFile(file, actor);
    return this.toResponseDto(file);
  }

  async getPublicFileByPublicId(
    rawPublicId: string,
  ): Promise<DecryptedFileStream> {
    const cleanPublicId = rawPublicId.replace(/\.[^./]+$/, '').trim();
    if (!cleanPublicId) {
      throw DomainException.notFound('PublicFile', rawPublicId);
    }

    const file = await this.filesRepo.findByPublicId(cleanPublicId);
    if (!file || file.visibility !== 'PUBLIC') {
      throw DomainException.notFound('PublicFile', cleanPublicId);
    }

    const buffer = await this.storageAdapter.readBuffer(
      'public',
      file.storageKey,
    );
    return {
      buffer,
      mimeType: file.mimeType,
      fileName: file.originalName,
    };
  }

  async getContentStream(
    fileId: string,
    actor: ActiveActor,
  ): Promise<DecryptedFileStream> {
    const file = await this.filesRepo.findByIdOrThrow(fileId);
    this.assertCanReadFile(file, actor);

    const bucket = this.visibilityToBucket(file.visibility);
    const rawBuffer = await this.storageAdapter.readBuffer(
      bucket,
      file.storageKey,
    );

    if (file.visibility === 'ENCRYPTED') {
      if (!file.ivHex || !file.authTagHex) {
        throw new DomainException({
          code: ERROR_CODES.INTERNAL_ERROR,
          message: 'Metadata enkripsi file tidak lengkap',
          statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
        });
      }
      const decrypted = this.cryptoAdapter.decryptBuffer(
        rawBuffer,
        file.ivHex,
        file.authTagHex,
      );
      return {
        buffer: decrypted,
        mimeType: file.mimeType,
        fileName: file.originalName,
      };
    }

    return {
      buffer: rawBuffer,
      mimeType: file.mimeType,
      fileName: file.originalName,
    };
  }

  async getOwnedFileOrThrow(
    fileId: string,
    userId: string,
  ): Promise<FileResponseDto> {
    const file = await this.filesRepo.findByIdOrThrow(fileId);
    if (file.ownerId !== userId) {
      throw new DomainException({
        code: ERROR_CODES.FORBIDDEN,
        message: 'File bukan milik pengguna aktif',
        statusCode: HttpStatus.FORBIDDEN,
      });
    }
    return this.toResponseDto(file);
  }

  async deleteFile(
    fileId: string,
    actor: ActiveActor,
  ): Promise<{ deleted: true; id: string }> {
    const file = await this.filesRepo.findByIdOrThrow(fileId);
    this.assertCanManageFile(file, actor);

    await this.storageAdapter.deleteIfExists(
      this.visibilityToBucket(file.visibility),
      file.storageKey,
    );
    await this.filesRepo.deleteById(file.id);

    return { deleted: true, id: file.id };
  }

  async deleteFileIfOwned(fileId: string, userId: string): Promise<void> {
    const file = await this.filesRepo.findByIdOrThrow(fileId);
    if (file.ownerId !== userId) {
      return;
    }

    await this.storageAdapter.deleteIfExists(
      this.visibilityToBucket(file.visibility),
      file.storageKey,
    );
    await this.filesRepo.deleteById(file.id);
  }

  private generateCuidId(prefix: string): string {
    return `${prefix}_${createId()}`;
  }

  private sanitizeFolderSegment(value?: string | null): string | null {
    if (!value || typeof value !== 'string') {
      return null;
    }
    const cleaned = value.trim().replace(/[^a-zA-Z0-9_-]/g, '');
    return cleaned.length > 0 ? cleaned : null;
  }

  private async resolveOwnerFolderFromCommand(
    cmd: CommandWithOwnerPublicId,
  ): Promise<string> {
    const directPublicId = this.sanitizeFolderSegment(cmd.ownerPublicId);
    if (directPublicId) {
      return directPublicId;
    }

    const repoWithOwnerLookup = this.filesRepo as FilesRepository & {
      findOwnerPublicIdByOwnerId?: (ownerId: string) => Promise<string | null>;
    };
    if (typeof repoWithOwnerLookup.findOwnerPublicIdByOwnerId === 'function') {
      const lookedUp = this.sanitizeFolderSegment(
        await repoWithOwnerLookup.findOwnerPublicIdByOwnerId(cmd.ownerId),
      );
      if (lookedUp) {
        return lookedUp;
      }
    }

    return `u_${createId()}`;
  }

  private resolveOwnerFolderFromEntity(file: FileWithOwnerPublicId): string {
    const fromRelation = this.sanitizeFolderSegment(file.owner?.publicId);
    if (fromRelation) {
      return fromRelation;
    }

    const fromField = this.sanitizeFolderSegment(file.ownerPublicId);
    if (fromField) {
      return fromField;
    }

    const firstSegment = file.storageKey.split('/')[0];
    const cleanedSegment = this.sanitizeFolderSegment(firstSegment);
    return cleanedSegment ?? `u_${createId()}`;
  }

  private resolvePurposeGroup(purpose?: string | null): {
    folder: string;
    prefix: string;
  } {
    const normalized = (purpose ?? '').trim().toLowerCase();
    if (normalized && PURPOSE_FOLDER_MAP[normalized]) {
      return PURPOSE_FOLDER_MAP[normalized];
    }
    return { folder: 'general', prefix: 'fl' };
  }

  private validateFile(cmd: UploadFileCommand): void {
    const maxBytes =
      cmd.purpose === 'avatar' ? 3 * 1024 * 1024 : 10 * 1024 * 1024;

    if (cmd.sizeBytes <= 0 || cmd.sizeBytes > maxBytes) {
      throw new DomainException({
        code: ERROR_CODES.VALIDATION_ERROR,
        message: `Ukuran file melebihi batas maksimum (${maxBytes} bytes)`,
        statusCode: HttpStatus.BAD_REQUEST,
      });
    }

    const allowedSet =
      cmd.visibility === 'PUBLIC' || cmd.purpose === 'avatar'
        ? ALLOWED_IMAGE_MIMES
        : ALLOWED_DOC_MIMES;

    if (!allowedSet.has(cmd.mimeType)) {
      throw new DomainException({
        code: ERROR_CODES.VALIDATION_ERROR,
        message: `Tipe file "${cmd.mimeType}" tidak diizinkan`,
        statusCode: HttpStatus.BAD_REQUEST,
      });
    }
  }

  private assertCanReadFile(file: StoredFileEntity, actor: ActiveActor): void {
    if (file.visibility === 'PUBLIC') {
      return;
    }

    const isOwner = file.ownerId === actor.userId;
    const isPrivileged =
      file.visibility === 'PRIVATE' &&
      (actor.role === 'owner' || actor.role === 'admin');

    if (!isOwner && !isPrivileged) {
      throw new DomainException({
        code: ERROR_CODES.FORBIDDEN,
        message: 'Kamu tidak memiliki akses ke file ini',
        statusCode: HttpStatus.FORBIDDEN,
      });
    }
  }

  private assertCanManageFile(
    file: StoredFileEntity,
    actor: ActiveActor,
  ): void {
    const isOwner = file.ownerId === actor.userId;
    const isAdmin = actor.role === 'owner' || actor.role === 'admin';

    if (!isOwner && !isAdmin) {
      throw new DomainException({
        code: ERROR_CODES.FORBIDDEN,
        message: 'Kamu tidak memiliki izin menghapus file ini',
        statusCode: HttpStatus.FORBIDDEN,
      });
    }
  }

  private visibilityToBucket(visibility: FileVisibility): StorageBucketKind {
    if (visibility === 'PUBLIC') return 'public';
    if (visibility === 'ENCRYPTED') return 'encrypted';
    return 'private';
  }

  private resolveExtension(originalName: string, mimeType: string): string {
    const ext = path.extname(originalName).toLowerCase();
    if (ext && /^[a-z0-9.]+$/.test(ext)) {
      return ext;
    }
    const map: Record<string, string> = {
      'image/jpeg': '.jpg',
      'image/png': '.png',
      'image/webp': '.webp',
      'application/pdf': '.pdf',
      'text/plain': '.txt',
    };
    return map[mimeType] ?? '.bin';
  }
}
