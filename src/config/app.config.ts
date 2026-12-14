import { registerAs } from '@nestjs/config';

export interface AppConfigValues {
  nodeEnv: 'development' | 'test' | 'production';
  port: number;
  apiPrefix: string;
  corsOrigins: string[];
  corsAllowCredentials: boolean;
  corsMaxAgeSeconds: number;
  compressionEnabled: boolean;
  compressionThresholdBytes: number;
  swaggerEnabled: boolean;
}

const DEFAULT_DEV_ORIGINS = [
  'http://localhost:3000',
  'http://localhost:3001',
  'http://127.0.0.1:3000',
  'http://127.0.0.1:3001',
];

function parseCorsOrigins(
  raw: string | undefined,
  nodeEnv: AppConfigValues['nodeEnv'],
): string[] {
  const parsed = (raw ?? '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);

  if (parsed.length > 0) {
    return parsed;
  }

  // Saat development/test, beri default localhost agar tidak terblokir saat belum set CORS_ORIGINS
  return nodeEnv === 'production' ? [] : DEFAULT_DEV_ORIGINS;
}

export default registerAs('app', (): AppConfigValues => {
  const rawEnv = (process.env.NODE_ENV ?? 'development').trim().toLowerCase();
  const nodeEnv: AppConfigValues['nodeEnv'] =
    rawEnv === 'production' || rawEnv === 'test' ? rawEnv : 'development';

  const corsOrigins = parseCorsOrigins(process.env.CORS_ORIGINS, nodeEnv);
  const corsAllowCredentials =
    (process.env.CORS_CREDENTIALS ?? 'true').trim().toLowerCase() === 'true';
  const corsMaxAgeSeconds = Number(process.env.CORS_MAX_AGE ?? 86400);

  const compressionEnabled =
    (process.env.COMPRESSION_ENABLED ?? 'true').trim().toLowerCase() === 'true';
  const compressionThresholdBytes = Number(
    process.env.COMPRESSION_THRESHOLD ?? 1024,
  );

  const swaggerEnabled =
    (process.env.SWAGGER_ENABLED ?? 'true').trim().toLowerCase() === 'true' &&
    nodeEnv !== 'production';

  return {
    nodeEnv,
    port: Number(process.env.PORT ?? 3000),
    apiPrefix: (process.env.API_PREFIX ?? 'api/v1').replace(/^\/+|\/+$/g, ''),
    corsOrigins,
    corsAllowCredentials,
    corsMaxAgeSeconds: Number.isFinite(corsMaxAgeSeconds)
      ? corsMaxAgeSeconds
      : 86400,
    compressionEnabled,
    compressionThresholdBytes: Number.isFinite(compressionThresholdBytes)
      ? compressionThresholdBytes
      : 1024,
    swaggerEnabled,
  };
});