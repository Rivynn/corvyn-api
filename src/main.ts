import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import type { Request, Response } from 'express';
import { Logger } from 'nestjs-pino';
import { setupSwagger } from '@config/swagger.config';
import { AppModule, ObserveInstrument } from './app.module';
import type { AppConfigValues } from '@config/app.config';

function buildCorsOriginResolver(
  allowedOrigins: string[],
  isProduction: boolean,
  allowCredentials: boolean,
) {
  const hasWildcard = allowedOrigins.includes('*');

  return (
    origin: string | undefined,
    callback: (err: Error | null, allow?: boolean) => void,
  ): void => {
    // Izinkan request tanpa header Origin (curl, healthcheck, server-to-server, native mobile client)
    if (!origin) {
      callback(null, true);
      return;
    }

    if (hasWildcard) {
      if (isProduction && allowCredentials) {
        console.warn(
          '[CORS] CORS_ORIGINS="*" dengan credentials=true tidak disarankan di production',
        );
      }
      callback(null, true);
      return;
    }

    if (allowedOrigins.includes(origin)) {
      callback(null, true);
      return;
    }

    callback(new Error(`Origin "${origin}" tidak diizinkan oleh CORS`), false);
  };
}

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    instrument: ObserveInstrument,
    bufferLogs: true,
  });

  // Matikan header X-Powered-By untuk efisiensi kecil dan keamanan dasar
  app.disable('x-powered-by');

  const configService = app.get(ConfigService);
  const appCfg = configService.get<AppConfigValues>('app');

  const nodeEnv = appCfg?.nodeEnv ?? 'development';
  const isProduction = nodeEnv === 'production';
  const port = appCfg?.port ?? Number(process.env.PORT ?? 3000);
  const apiPrefix = appCfg?.apiPrefix ?? (process.env.API_PREFIX ?? 'api/v1');
  const cookieName = process.env.REFRESH_COOKIE_NAME ?? 'corvyn_refresh_token';
  const swaggerEnabled = appCfg?.swaggerEnabled ?? false;

  const corsOrigins = appCfg?.corsOrigins ?? [];
  const corsAllowCredentials = appCfg?.corsAllowCredentials ?? true;
  const corsMaxAgeSeconds = appCfg?.corsMaxAgeSeconds ?? 86400;

  const compressionEnabled = appCfg?.compressionEnabled ?? true;
  const compressionThresholdBytes = appCfg?.compressionThresholdBytes ?? 1024;

  app.setGlobalPrefix(apiPrefix);
  app.use(cookieParser());

  if (compressionEnabled) {
    app.use(
      compression({
        threshold: compressionThresholdBytes,
        filter: (req: Request, res: Response) => {
          if (req.headers['x-no-compression']) {
            return false;
          }
          return compression.filter(req, res);
        },
      }),
    );
  }

  // Konfigurasi CORS dengan cache preflight agar request berulang lebih cepat
  app.enableCors({
    origin: buildCorsOriginResolver(
      corsOrigins,
      isProduction,
      corsAllowCredentials,
    ),
    credentials: corsAllowCredentials,
    methods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE', 'OPTIONS'],
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'X-Trace-Id',
      'X-Request-Id',
      'X-Client-Type',
      'X-No-Compression',
    ],
    exposedHeaders: ['X-Trace-Id', 'X-Request-Id'],
    maxAge: corsMaxAgeSeconds,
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