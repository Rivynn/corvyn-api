import { Column, Entity, Index } from 'typeorm';
import { BaseEntity } from '@infrastructure/database/base.entity';
import type { FileVisibility } from '../types/file.types';

@Entity('stored_files')
@Index('idx_stored_files_owner', ['ownerId'])
@Index('idx_stored_files_visibility', ['visibility'])
@Index('uq_stored_files_key', ['storageKey'], { unique: true })
export class StoredFileEntity extends BaseEntity {
  @Column({ name: 'owner_id', type: 'varchar', length: 36 })
  ownerId!: string;

  @Column({ name: 'public_id', type: 'varchar', length: 64, unique: true })
  publicId: string;

  @Column({
    name: 'visibility',
    type: 'varchar',
    length: 16,
    default: 'PRIVATE',
  })
  visibility!: FileVisibility;

  @Column({ name: 'purpose', type: 'varchar', length: 64, nullable: true })
  purpose?: string | null;

  @Column({ name: 'original_name', type: 'varchar', length: 255 })
  originalName!: string;

  @Column({ name: 'storage_key', type: 'varchar', length: 255 })
  storageKey!: string;

  @Column({ name: 'mime_type', type: 'varchar', length: 120 })
  mimeType!: string;

  @Column({ name: 'size_bytes', type: 'bigint' })
  sizeBytes!: number;

  @Column({ name: 'iv_hex', type: 'varchar', length: 64, nullable: true })
  ivHex?: string | null;

  @Column({ name: 'auth_tag_hex', type: 'varchar', length: 64, nullable: true })
  authTagHex?: string | null;
}
