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

export const SWAGGER_SECURITY = {
  BEARER_JWT: 'access-token',
  REFRESH_COOKIE: 'refresh-cookie',
} as const;

export const SWAGGER_TAGS = {
  HEALTH: 'Health',
  AUTH: 'Auth',
  USERS: 'Users',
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
  docsPath?: string;
}

export function setupSwagger(
  app: INestApplication,
  options: SwaggerSetupOptions,
): void {
  if (!options.enabled) {
    return;
  }

  const docsPath = options.docsPath ?? `${options.apiPrefix}/docs`;

  const config = new DocumentBuilder()
    .setTitle('Corvyn Core API')
    .setDescription(
      [
        'REST & SSE Backend API untuk manajemen katalog layanan/produk, pemrosesan & pelacakan order klien, alur kerja task tim, serta kontrol akses berbasis role.',
        '',
        '### Konvensi Standar',
        '- **Envelope Konsisten:** Seluruh response sukses dan error dibungkus dengan properti `success`, `meta`, dan `trace`.',
        '- **Distributed Tracing:** Kirim header opsional `X-Trace-Id` / `X-Request-Id` untuk pelacakan lintas log Pino.',
        '- **Dual Auth:** Gunakan `Bearer JWT` untuk request terautentikasi (Web & Android) dan `HttpOnly Cookie` untuk refresh sesi web.',
      ].join('\n'),
    )
    .setVersion('1.0.0')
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
        description: 'HttpOnly Refresh Token Cookie (khusus klien Web Next.js)',
      },
      SWAGGER_SECURITY.REFRESH_COOKIE,
    )
    .addGlobalParameters({
      name: 'X-Trace-Id',
      in: 'header',
      required: false,
      description:
        'Correlation / Trace ID opsional dari client (otomatis di-generate server bila kosong)',
      schema: {
        type: 'string',
        example: 'trc_8f9c2b1a4d6e',
      },
    })
    .addTag(
      SWAGGER_TAGS.HEALTH,
      'Pengecekan status API dan konektivitas database',
    )
    .addTag(
      SWAGGER_TAGS.AUTH,
      'Google OAuth (Web & Android), JWT Access Token & Refresh Token Rotation',
    )
    .addTag(
      SWAGGER_TAGS.USERS,
      'Manajemen akun internal (maks 50 user), role & status aktif',
    )
    .addTag(
      SWAGGER_TAGS.NAVIGATION,
      'Menu dinamis terautentikasi (GET /me/navigation) & policy RBAC',
    )
    .addTag(
      SWAGGER_TAGS.CATALOG,
      'Manajemen katalog layanan/produk & konten portofolio terpublikasi',
    )
    .addTag(
      SWAGGER_TAGS.ORDERS,
      'Pengajuan order, tracking publik, state machine & riwayat status',
    )
    .addTag(
      SWAGGER_TAGS.WORKSPACE,
      'Manajemen proyek dan penugasan task tim/worker',
    )
    .addTag(
      SWAGGER_TAGS.GAMIFICATION,
      'Poin/XP, level dan riwayat ledger berbasis event',
    )
    .addTag(
      SWAGGER_TAGS.VAULT,
      'Digital library, catatan teknis/SOP dan jurnal',
    )
    .addTag(
      SWAGGER_TAGS.REALTIME,
      'Server-Sent Events (SSE) stream & heartbeat per role',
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
    swaggerOptions: {
      persistAuthorization: true,
      displayRequestDuration: true,
      docExpansion: 'none',
      filter: true,
      tagsSorter: 'alpha',
      operationsSorter: 'alpha',
    },
    customSiteTitle: 'Corvyn Core API — OpenAPI Docs',
  });
}
