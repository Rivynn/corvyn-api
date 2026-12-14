import { registerAs } from '@nestjs/config';

export interface AppConfigValues {
  nodeEnv: 'development' | 'test' | 'production';
  port: number;
  apiPrefix: string;
  corsOrigins: string[];
  swaggerEnabled: boolean;
}

export default registerAs('app', (): AppConfigValues => {
  const nodeEnv = (process.env.NODE_ENV ??
    'development') as AppConfigValues['nodeEnv'];
  const corsOrigins = (process.env.CORS_ORIGINS ?? '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);

  const swaggerEnabled =
    (process.env.SWAGGER_ENABLED ?? 'true').toLowerCase() === 'true' &&
    nodeEnv !== 'production';

  return {
    nodeEnv,
    port: Number(process.env.PORT ?? 3000),
    apiPrefix: process.env.API_PREFIX ?? 'api/v1',
    corsOrigins,
    swaggerEnabled,
  };
});
