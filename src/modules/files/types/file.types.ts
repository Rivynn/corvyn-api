export type FileVisibility = 'PUBLIC' | 'PRIVATE' | 'ENCRYPTED';

export interface UploadFileCommand {
  ownerId: string;
  visibility: FileVisibility;
  purpose?: string | null;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  buffer: Buffer;
}

export interface DecryptedFileStream {
  buffer: Buffer;
  mimeType: string;
  fileName: string;
}