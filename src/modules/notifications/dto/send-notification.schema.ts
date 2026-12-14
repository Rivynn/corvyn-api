import { z } from 'zod';

export const SendNotificationSchema = z
  .object({
    type: z.string().trim().min(2).max(80).default('announcement'),
    category: z.string().trim().min(1).max(64).default('general'),
    title: z.string().trim().min(2, 'Judul wajib diisi').max(160),
    body: z.string().trim().min(1, 'Isi pesan wajib diisi').max(2000),
    imageUrl: z.string().trim().max(500).nullable().optional(),
    actionUrl: z.string().trim().max(500).nullable().optional(),
    data: z.record(z.string(), z.string()).optional(),
    target: z.object({
      userIds: z.array(z.string().uuid()).optional(),
      roleCodes: z.array(z.string().trim().min(1)).optional(),
      permissionCodes: z.array(z.string().trim().min(1)).optional(),
      broadcastAll: z.boolean().optional(),
      excludeUserIds: z.array(z.string().uuid()).optional(),
    }),
  })
  .refine(
    (val) =>
      Boolean(val.target.broadcastAll) ||
      Boolean(val.target.userIds && val.target.userIds.length > 0) ||
      Boolean(val.target.roleCodes && val.target.roleCodes.length > 0) ||
      Boolean(
        val.target.permissionCodes && val.target.permissionCodes.length > 0,
      ),
    {
      message:
        'Pilih minimal satu target: broadcastAll, userIds, roleCodes, atau permissionCodes',
      path: ['target'],
    },
  );

export type SendNotificationInput = z.infer<typeof SendNotificationSchema>;