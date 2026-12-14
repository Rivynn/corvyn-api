import { z } from 'zod';

export const PanelContextSchema = z.enum([
  'main_panel',
  'personal_workspace',
  'corvyn_team',
  'business_hub',
  'client_order',
]);

export type PanelContextInput = z.infer<typeof PanelContextSchema>;

/**
 * Mendukung route key logis (misal: "admin.overview", "workspace.home", "corvyn_home.board")
 * maupun path relatif/dinamis (misal: "/admin", "/workspace/{id}", "/corvyn-home").
 */
const RouteIdentifierSchema = z
  .string()
  .trim()
  .min(1, 'Default route wajib diisi')
  .max(160)
  .regex(
    /^[a-zA-Z0-9._/{}-]+$/,
    'Format route tidak valid',
  );

export const CreateRoleSchema = z.object({
  code: z
    .string()
    .trim()
    .min(2, 'Kode role minimal 2 karakter')
    .max(60, 'Kode role maksimal 60 karakter')
    .regex(
      /^[a-z0-9_-]+$/,
      'Kode role hanya boleh berisi huruf kecil, angka, underscore (_), atau strip (-)',
    ),
  name: z
    .string()
    .trim()
    .min(2, 'Nama role minimal 2 karakter')
    .max(100, 'Nama role maksimal 100 karakter'),
  description: z
    .string()
    .trim()
    .max(255, 'Deskripsi maksimal 255 karakter')
    .nullable()
    .optional(),
  icon: z
    .string()
    .trim()
    .min(1, 'Icon wajib diisi')
    .max(80)
    .default('tabler-shield'),
  color: z
    .string()
    .trim()
    .min(3, 'Warna wajib diisi')
    .max(32)
    .default('#059669'),
  panelKey: PanelContextSchema.default('main_panel'),
  defaultRoute: RouteIdentifierSchema.default('admin.overview'),
  permissionCodes: z
    .array(z.string().trim().min(1))
    .transform((codes) => Array.from(new Set(codes)))
    .default([]),
});

export type CreateRoleInput = z.infer<typeof CreateRoleSchema>;

export const UpdateRoleSchema = CreateRoleSchema.omit({ code: true }).partial();

export type UpdateRoleInput = z.infer<typeof UpdateRoleSchema>;

export const AssignRolePermissionsSchema = z.object({
  permissionCodes: z
    .array(z.string().trim().min(1))
    .transform((codes) => Array.from(new Set(codes))),
});

export type AssignRolePermissionsInput = z.infer<
  typeof AssignRolePermissionsSchema
>;