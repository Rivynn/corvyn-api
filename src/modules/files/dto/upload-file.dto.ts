// src/modules/files/dto/upload-file.dto.ts
import { z } from 'zod';

export const UploadFileMetadataSchema = z.object({
  visibility: z.enum(['PUBLIC', 'PRIVATE', 'ENCRYPTED']).default('PRIVATE'),
  purpose: z
    .string()
    .trim()
    .max(64)
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined)),
});
export type UploadFileMetadataInput = z.infer<typeof UploadFileMetadataSchema>;