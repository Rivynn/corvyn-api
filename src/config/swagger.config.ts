import { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import {
  SwaggerErrorBodyDto,
  SwaggerErrorDetailDto,
  SwaggerErrorEnvelopeDto,
  SwaggerPaginationMetaDto,
  SwaggerResponseMetaDto,
  SwaggerTraceMetaDto,
} from '@common/contracts/api-response.type';
import { createSwaggerAccessMiddleware } from '@common/middleware/swagger-access.middleware';

export const SWAGGER_SECURITY = {
  BEARER_JWT: 'access-token',
  REFRESH_COOKIE: 'refresh-cookie',
} as const;

export const SWAGGER_TAGS = {
  DEV: 'Dev & Diagnostics',
  HEALTH: 'Health',
  AUTH: 'Auth',
  USERS: 'Users',
  RBAC: 'RBAC',
  NAVIGATION: 'Navigation & RBAC',
  CATALOG: 'Catalog',
  ORDERS: 'Orders',
  WORKSPACE: 'Workspace',
  GAMIFICATION: 'Gamification',
  VAULT: 'Vault',
  REALTIME: 'Realtime SSE',
} as const;

export interface SwaggerSetupOptions {
  apiPrefix: string;
  cookieName: string;
  enabled: boolean;
  accessKey?: string;
  docsPath?: string;
  port?: number;
}

const SWAGGER_CUSTOM_CSS = `
  .swagger-ui .topbar {
    background: linear-gradient(90deg, #0b1f1a 0%, #102a24 100%);
    border-bottom: 1px solid rgba(16, 185, 129, 0.25);
    padding: 10px 0;
  }
  .swagger-ui .topbar .topbar-wrapper a {
    display: flex;
    align-items: center;
    gap: 10px;
  }
  .swagger-ui .info .title {
    font-size: 28px;
    font-weight: 700;
    letter-spacing: -0.02em;
    color: #0f172a;
  }
  .swagger-ui .info .title small.version-stamp {
    background: #059669;
    border-radius: 999px;
    padding: 2px 10px;
    font-size: 11px;
    vertical-align: middle;
  }
  .swagger-ui .info .description {
    font-size: 14px;
    line-height: 1.6;
    color: #334155;
  }
  .swagger-ui .opblock-tag {
    border-radius: 10px;
    border: 1px solid #e2e8f0;
    background: #f8fafc;
    margin: 0 0 12px 0;
    padding: 10px 16px;
    font-weight: 600;
  }
  .swagger-ui .opblock {
    border-radius: 10px;
    box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04);
    margin: 0 0 10px 0;
  }
  .swagger-ui .opblock .opblock-summary {
    border-radius: 10px;
  }
  .swagger-ui .btn.authorize {
    border-color: #059669;
    color: #059669;
    border-radius: 8px;
  }
  .swagger-ui .btn.authorize svg {
    fill: #059669;
  }
`;

export function setupSwagger(
  app: INestApplication,
  options: SwaggerSetupOptions,
): void {
  if (!options.enabled) {
    return;
  }

  const docsPath = options.docsPath ?? `${options.apiPrefix}/docs`;
  const port = options.port ?? 3000;

  if (options.accessKey) {
    app.use(createSwaggerAccessMiddleware(docsPath, options.accessKey));
  }

  const config = new DocumentBuilder()
    .setTitle('Corvyn Core API — Dev & Contract Reference')
    .setDescription(
      [
        'Dokumentasi kontrak HTTP & SSE untuk **Corvyn Core API** (mode *development* / internal).',
        '',
        '### Standar Response & Tracing',
        '- Semua payload sukses dan error memakai envelope `success`, `meta`, dan `trace`.',
        '- Kirim header opsional `X-Trace-Id` atau `X-Request-Id` untuk menelusuri log di Pino.',
        '- Endpoint berlabel **Dev & Diagnostics** khusus untuk pengujian dan observabilitas internal.',
      ].join('\n'),
    )
    .setVersion('v1-dev')
    .addServer(`http://localhost:${port}`, 'Local Development')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        name: 'Authorization',
        description: 'Masukkan JWT Access Token',
        in: 'header',
      },
      SWAGGER_SECURITY.BEARER_JWT,
    )
    .addCookieAuth(
      options.cookieName,
      {
        type: 'apiKey',
        in: 'cookie',
        name: options.cookieName,
        description: 'HttpOnly Refresh Token Cookie (Web)',
      },
      SWAGGER_SECURITY.REFRESH_COOKIE,
    )
    .addGlobalParameters({
      name: 'X-Trace-Id',
      in: 'header',
      required: false,
      description: 'Correlation / Trace ID opsional untuk pelacakan log',
      schema: {
        type: 'string',
        example: 'trc_8f9c2b1a4d6e',
      },
    })
    .addTag(
      SWAGGER_TAGS.DEV,
      'Endpoint khusus pengujian & diagnostik mode development',
    )
    .addTag(SWAGGER_TAGS.HEALTH, 'Status kesehatan API dan koneksi database')
    .addTag(
      SWAGGER_TAGS.CATALOG,
      'Manajemen katalog layanan/produk & portofolio',
    )
    .addTag(SWAGGER_TAGS.ORDERS, 'Pengajuan order, tracking & alur status')
    .addTag(SWAGGER_TAGS.WORKSPACE, 'Manajemen proyek dan task')
    .addTag(SWAGGER_TAGS.GAMIFICATION, 'Poin/XP, level & ledger')
    .addTag(SWAGGER_TAGS.VAULT, 'Digital library, catatan teknis & jurnal')
    .addTag(SWAGGER_TAGS.REALTIME, 'Server-Sent Events (SSE) live stream')
    .addTag(SWAGGER_TAGS.AUTH, 'Autentikasi & manajemen sesi (tahap lanjutan)')
    .addTag(SWAGGER_TAGS.USERS, 'Manajemen akun internal (tahap lanjutan)')
    .addTag(
      SWAGGER_TAGS.RBAC,
      'Manajemen role dinamis, metadata UI & permission',
    )
    .addTag(
      SWAGGER_TAGS.NAVIGATION,
      'Menu dinamis & policy akses (tahap lanjutan)',
    )
    .build();

  const document = SwaggerModule.createDocument(app, config, {
    extraModels: [
      SwaggerPaginationMetaDto,
      SwaggerResponseMetaDto,
      SwaggerTraceMetaDto,
      SwaggerErrorDetailDto,
      SwaggerErrorBodyDto,
      SwaggerErrorEnvelopeDto,
    ],
  });

  SwaggerModule.setup(docsPath, app, document, {
    useGlobalPrefix: false,
    customCss: SWAGGER_CUSTOM_CSS,
    customSiteTitle: 'Corvyn Core API — Dev Swagger Docs',
    swaggerOptions: {
      persistAuthorization: true,
      displayRequestDuration: true,
      docExpansion: 'list',
      filter: true,
      tryItOutEnabled: true,
      tagsSorter: 'alpha',
      operationsSorter: 'alpha',
    },
  });
}
