import { INestApplication, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import compression from 'compression';
import type { Request, Response } from 'express';

export interface HttpSecuritySettings {
  nodeEnv: string;
  isProduction: boolean;
  corsOrigins: string[];
  allowCredentials: boolean;
  maxAgeSeconds: number;
  compressionEnabled: boolean;
  compressionThresholdBytes: number;
}

export function resolveHttpSecuritySettings(
  configService: ConfigService,
): HttpSecuritySettings {
  const nodeEnv = configService.get<string>('app.nodeEnv') ?? 'development';
  const isProduction =
    configService.get<boolean>('app.isProduction') ?? nodeEnv === 'production';

  return {
    nodeEnv,
    isProduction,
    corsOrigins: configService.get<string[]>('app.cors.origins') ?? [
      'http://localhost:3000',
    ],
    allowCredentials:
      configService.get<boolean>('app.cors.allowCredentials') ?? true,
    maxAgeSeconds: configService.get<number>('app.cors.maxAgeSeconds') ?? 86400,
    compressionEnabled:
      configService.get<boolean>('app.compression.enabled') ?? true,
    compressionThresholdBytes:
      configService.get<number>('app.compression.compressionThresholdBytes') ??
      1024,
  };
}

export function applyCompressionAndCors(
  app: INestApplication,
  configService: ConfigService,
): void {
  const logger = new Logger('HttpSecurity');
  const settings = resolveHttpSecuritySettings(configService);

  if (settings.compressionEnabled) {
    app.use(
      compression({
        threshold: settings.compressionThresholdBytes,
        filter: (req: Request, res: Response) => {
          if (req.headers['x-no-compression']) {
            return false;
          }
          return compression.filter(req, res);
        },
      }),
    );
  }

  app.enableCors({
    origin: (
      origin: string | undefined,
      callback: (err: Error | null, allow?: boolean) => void,
    ) => {
      // Request tanpa Origin (misal curl, server-to-server, atau native mobile HTTP client)
      if (!origin) {
        callback(null, true);
        return;
      }

      if (settings.corsOrigins.includes('*')) {
        if (settings.isProduction && settings.allowCredentials) {
          logger.warn(
            'CORS_ORIGINS="*" bersama credentials=true tidak disarankan di production',
          );
        }
        callback(null, true);
        return;
      }

      const isAllowed = settings.corsOrigins.includes(origin);
      if (isAllowed) {
        callback(null, true);
        return;
      }

      logger.warn(`Blocked CORS origin: ${origin}`);
      callback(new Error(`Origin "${origin}" tidak diizinkan oleh CORS`), false);
    },
    credentials: settings.allowCredentials,
    methods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE', 'OPTIONS'],
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'X-Requested-With',
      'X-Trace-Id',
      'X-Client-Type',
      'Accept',
    ],
    exposedHeaders: ['X-Trace-Id', 'X-Total-Count'],
    maxAge: settings.maxAgeSeconds,
  });
}