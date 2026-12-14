import { z } from 'zod';

export const EnvSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'test', 'production'])
    .default('development'),
  PORT: z.coerce.number().int().positive().default(3000),
  API_PREFIX: z.string().min(1).default('api/v1'),
  CORS_ORIGINS: z.string().default('http://localhost:3000'),
  SWAGGER_ENABLED: z.string().default('true'),
  SWAGGER_ACCESS_KEY: z.string().optional().default(''),

  // MySQL & TypeORM
  DB_HOST: z.string().min(1).default('127.0.0.1'),
  DB_PORT: z.coerce.number().int().positive().default(3306),
  DB_USERNAME: z.string().min(1).default('root'),
  DB_PASSWORD: z.string().default(''),
  DB_DATABASE: z.string().min(1).default('corvyn_db'),
  DB_ALLOW_PUBLIC_KEY_RETRIEVAL: z.string().default('true'),

  // JWT & Cookie
  JWT_ACCESS_SECRET: z
    .string()
    .min(16)
    .default('dev_access_secret_change_in_prod'),
  JWT_ACCESS_EXPIRES_IN: z.string().default('15m'),
  JWT_REFRESH_SECRET: z
    .string()
    .min(16)
    .default('dev_refresh_secret_change_in_prod'),
  JWT_REFRESH_EXPIRES_IN: z.string().default('7d'),
  REFRESH_COOKIE_NAME: z.string().default('corvyn_refresh_token'),

  // Google OAuth
  GOOGLE_CLIENT_ID: z.string().optional().default(''),
  GOOGLE_CLIENT_SECRET: z.string().optional().default(''),
  GOOGLE_CALLBACK_URL: z.string().optional().default(''),

  // NestJS Observe
  OBSERVE_APP_KEY: z.string().optional().default('YOUR_APP_KEY'),
  OBSERVE_APP_SECRET: z.string().optional().default('YOUR_APP_SECRET'),
  OBSERVE_SERVICE_ID: z.string().min(1).default('corvyn-api'),
});

export type AppEnv = z.infer<typeof EnvSchema>;

export function validateEnv(config: Record<string, unknown>): AppEnv {
  const parsed = EnvSchema.safeParse(config);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join('; ');
    throw new Error(`Invalid environment variables: ${details}`);
  }
  return parsed.data;
}
