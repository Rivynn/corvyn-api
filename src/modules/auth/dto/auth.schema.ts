import { z } from 'zod';

export const ClientTypeSchema = z.enum(['web', 'mobile']).default('web');

export const UsernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, 'Username minimal 3 karakter')
  .max(30, 'Username maksimal 30 karakter')
  .regex(
    /^[a-z0-9._]+$/,
    'Username hanya boleh huruf kecil, angka, titik (.), atau underscore (_)',
  )
  .refine(
    (val) => !val.startsWith('.') && !val.endsWith('.') && !val.includes('..'),
    'Format titik pada username tidak valid',
  );

export const PhoneNumberSchema = z
  .string()
  .trim()
  .min(9, 'Nomor HP minimal 9 digit')
  .max(20, 'Nomor HP maksimal 20 karakter')
  .regex(
    /^(\+62|62|08)[0-9]{7,15}$/,
    'Format nomor HP Indonesia tidak valid (contoh: 081234567890 atau +6281234567890)',
  );

export const RegisterManualSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email('Format email tidak valid')
    .max(160),
  username: UsernameSchema,
  fullName: z
    .string()
    .trim()
    .min(2, 'Nama lengkap minimal 2 karakter')
    .max(140),
  phoneNumber: PhoneNumberSchema,
  password: z
    .string()
    .min(8, 'Password minimal 8 karakter')
    .max(128, 'Password maksimal 128 karakter'),
  clientType: ClientTypeSchema,
});

export type RegisterManualInput = z.infer<typeof RegisterManualSchema>;

export const LoginManualSchema = z
  .object({
    identifier: z.string().trim().min(3).max(160).optional(),
    email: z.string().trim().min(3).max(160).optional(),
    password: z.string().min(1, 'Password wajib diisi').max(128),
    clientType: ClientTypeSchema,
  })
  .transform((val, ctx) => {
    const rawIdentifier = (val.identifier ?? val.email ?? '')
      .trim()
      .toLowerCase();
    if (!rawIdentifier) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['identifier'],
        message: 'Username atau email wajib diisi',
      });
      return z.NEVER;
    }
    return {
      identifier: rawIdentifier,
      password: val.password,
      clientType: val.clientType,
    };
  });

export type LoginManualInput = z.infer<typeof LoginManualSchema>;

export const GoogleAuthSchema = z.object({
  idToken: z.string().trim().min(10, 'Google ID Token tidak valid'),
  fullName: z.string().trim().min(2).max(140).optional(),
  phoneNumber: PhoneNumberSchema.optional(),
  clientType: ClientTypeSchema,
});

export type GoogleAuthInput = z.infer<typeof GoogleAuthSchema>;

export const RefreshTokenSchema = z.object({
  refreshToken: z.string().trim().optional(),
  clientType: ClientTypeSchema,
});

export type RefreshTokenInput = z.infer<typeof RefreshTokenSchema>;

export const ForgotPasswordSchema = z.object({
  email: z.string().trim().toLowerCase().email('Format email tidak valid'),
});

export type ForgotPasswordInput = z.infer<typeof ForgotPasswordSchema>;

export const ConfirmPasswordResetSchema = z.object({
  token: z.string().trim().min(10),
  newPassword: z.string().min(8).max(128),
});

export type ConfirmPasswordResetInput = z.infer<
  typeof ConfirmPasswordResetSchema
>;

export const ChangePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8).max(128),
});

export type ChangePasswordInput = z.infer<typeof ChangePasswordSchema>;


export const CompleteProfileSchema = z.object({
  phoneNumber: PhoneNumberSchema,
  username: UsernameSchema.optional(),
  fullName: z.string().trim().min(2, 'Nama lengkap minimal 2 karakter').max(140).optional(),
});

export type CompleteProfileInput = z.infer<typeof CompleteProfileSchema>;

export const SessionIdParamSchema = z.object({
  sessionId: z.string().uuid('Format sessionId tidak valid'),
});

export type SessionIdParamInput = z.infer<typeof SessionIdParamSchema>;