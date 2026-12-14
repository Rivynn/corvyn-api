import { z } from 'zod';

export const UpdateAvatarSchema = z.object({
  fileId: z.string().uuid('fileId harus berupa UUID valid'),
});

export type UpdateAvatarInput = z.infer<typeof UpdateAvatarSchema>;