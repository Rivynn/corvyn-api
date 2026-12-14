import { z } from 'zod';

const nonEmptyTrimmed = (max: number, label: string) =>
  z.string().trim().min(1, `${label} tidak boleh kosong`).max(max);

export const UpdateAppConfigSchema = z.object({
  appName: nonEmptyTrimmed(120, 'Nama aplikasi').optional(),
  appShortName: nonEmptyTrimmed(40, 'Nama singkat aplikasi').optional(),
  tagline: nonEmptyTrimmed(240, 'Tagline aplikasi').optional(),
  logoUrl: nonEmptyTrimmed(500, 'Logo aplikasi').optional(),
  logoDarkUrl: nonEmptyTrimmed(500, 'Logo mode gelap').optional(),
  faviconUrl: nonEmptyTrimmed(500, 'Favicon aplikasi').optional(),
  supportEmail: z.string().trim().email('Format email tidak valid').max(160).optional(),
  supportPhone: nonEmptyTrimmed(40, 'Nomor kontak').optional(),
  defaultLocale: nonEmptyTrimmed(16, 'Locale').optional(),
  defaultTimezone: nonEmptyTrimmed(64, 'Timezone').optional(),
  maintenanceMode: z.boolean().optional(),
  maintenanceTitle: nonEmptyTrimmed(160, 'Judul maintenance').optional(),
  maintenanceMessage: nonEmptyTrimmed(2000, 'Pesan maintenance').optional(),
  maintenanceEstimatedEndAt: z.string().datetime().nullable().optional(),
  maintenanceAllowBypass: z.boolean().optional(),
});

export type UpdateAppConfigInput = z.infer<typeof UpdateAppConfigSchema>;