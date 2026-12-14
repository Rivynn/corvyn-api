import { FileVisibility } from '../types/file.types';

export interface FileResponseDto {
  id: string;
  publicId: string;
  ownerId: string;
  visibility: FileVisibility;
  purpose: string | null;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  url: string;
  createdAt: Date;
}
