// src/modules/files/dto/file-response.dto.ts
import { FileVisibility } from '../types/file.types';

export interface FileResponseDto {
  id: string;
  ownerId: string;
  visibility: FileVisibility;
  purpose: string | null;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  url: string;
  createdAt: Date;
}