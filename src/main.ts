import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import cookieParser from 'cookie-parser';
import { Logger } from 'nestjs-pino';
import { AppModule, ObserveInstrument } from './app.module';
import { setupSwagger } from '@config/swagger.config';

function parseCorsOrigins(rawOrigins: string | undefined): boolean | string[] {
  if (!rawOrigins || rawOrigins.trim() === '') {
    return false;
  }

  const origins = rawOrigins
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  if (origins.includes('*')) {
    return true;
  }

  return origins.length > 0 ? origins : false;
}

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    instrument: ObserveInstrument,
    bufferLogs: true,
  });

  // Matikan header X-Powered-By untuk efisiensi kecil dan keamanan dasar
  app.disable('x-powered-by');

  const nodeEnv = process.env.NODE_ENV ?? 'development';
  const port = Number(process.env.PORT ?? 3000);
  const apiPrefix = process.env.API_PREFIX ?? 'api/v1';
  const cookieName = process.env.REFRESH_COOKIE_NAME ?? 'corvyn_refresh_token';
  const swaggerEnabled =
    (process.env.SWAGGER_ENABLED ?? 'true').toLowerCase() === 'true' &&
    nodeEnv !== 'production';

  app.setGlobalPrefix(apiPrefix);
  app.use(cookieParser());

  // Konfigurasi CORS dengan cache preflight agar request berulang lebih cepat
  app.enableCors({
    origin: parseCorsOrigins(process.env.CORS_ORIGINS),
    credentials: true,
    methods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE', 'OPTIONS'],
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'X-Trace-Id',
      'X-Request-Id',
      'X-Client-Type',
    ],
    exposedHeaders: ['X-Trace-Id', 'X-Request-Id'],
    maxAge: 86400,
  });

  setupSwagger(app, {
    apiPrefix,
    cookieName,
    enabled: swaggerEnabled,
    accessKey: process.env.SWAGGER_ACCESS_KEY,
    docsPath: `${apiPrefix}/docs`,
    port,
  });

  // Pasang logger Pino jika sudah terdaftar di app.module.ts
  const pinoLogger = app.get(Logger, { strict: false });
  if (pinoLogger) {
    app.useLogger(pinoLogger);
  }

  // Graceful shutdown agar koneksi DB / SSE / worker tertutup bersih saat restart/deploy
  app.enableShutdownHooks();

  await app.listen(port);
}

void bootstrap();
