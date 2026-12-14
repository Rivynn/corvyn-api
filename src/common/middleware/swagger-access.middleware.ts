import { HttpStatus } from '@nestjs/common';
import { NextFunction, Request, Response } from 'express';
import { generatePrefixedId } from '../utils/id.util';

export function createSwaggerAccessMiddleware(
  docsBasePath: string,
  accessKey: string,
) {
  const normalizedBase = docsBasePath.startsWith('/')
    ? docsBasePath
    : `/${docsBasePath}`;

  return (req: Request, res: Response, next: NextFunction): void => {
    const requestPath = req.originalUrl.split('?')[0] ?? '';
    const isSwaggerRoute =
      requestPath === normalizedBase ||
      requestPath.startsWith(`${normalizedBase}/`) ||
      requestPath === `${normalizedBase}-json` ||
      requestPath === `${normalizedBase}-yaml`;

    const isSwaggerAsset = /\.(js|css|map|png|svg|ico)$/i.test(requestPath);

    if (!isSwaggerRoute || isSwaggerAsset || !accessKey) {
      next();
      return;
    }

    const headerKey = req.header('x-swagger-key')?.trim();
    const queryKey =
      typeof req.query.docsKey === 'string' ? req.query.docsKey.trim() : '';
    const providedKey = headerKey || queryKey;

    if (providedKey !== accessKey) {
      const traceId =
        req.header('x-trace-id')?.trim() || generatePrefixedId('trc');
      const requestId =
        req.header('x-request-id')?.trim() || generatePrefixedId('req');

      res.status(HttpStatus.UNAUTHORIZED).json({
        success: false,
        error: {
          code: 'SWAGGER_ACCESS_DENIED',
          message:
            'Akses dokumentasi API dibatasi. Sertakan header x-swagger-key atau query docsKey yang valid.',
        },
        meta: {
          timestamp: new Date().toISOString(),
          version: 'v1',
        },
        trace: {
          traceId,
          requestId,
          durationMs: 0,
        },
      });
      return;
    }

    next();
  };
}
