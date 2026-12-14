# Corvyn Core API (`corvyn-api`)

Backend layanan inti **Corvyn** yang dibangun dengan **NestJS**, **TypeScript**, **TypeORM**, **MySQL**, **Zod**, **Pino**, dan **Swagger OpenAPI**.

---

## Tech Stack

- **Runtime & Framework:** Node.js, NestJS, TypeScript
- **Database & ORM:** MySQL, TypeORM
- **Validation & Contracts:** Zod
- **Logging & Observability:** `nestjs-pino`, `@nestjs/observe`
- **API Documentation:** Swagger OpenAPI (`/api/v1/docs`)
- **Testing & Quality:** Jest, ESLint / Oxlint, Prettier

---

## Struktur Proyek

```text
corvyn-api/
├── docs/
│   └── architecture.md        # Spesifikasi arsitektur sistem
├── src/
│   ├── config/                # Validasi env, konfigurasi app/db/auth & Swagger
│   ├── common/                # Contracts, context, decorators, filters, guards, interceptors, middleware, pipes & utils
│   ├── infrastructure/          # Logger Pino, database MySQL/TypeORM, adapters & health check
│   ├── modules/               # Modul domain fitur
│   ├── app.module.ts
│   └── main.ts
├── test/
├── .env.example
├── jest.config.ts
├── tsconfig.json
└── package.json
```
Setup & Menjalankan Aplikasi
1. Install Dependencies
   ```Bash
   yarn install
   ```
2. Konfigurasi Environment
   ```Bash
   cp .env.example .env
   ```
   Sesuaikan konfigurasi port, prefix API, kredensial MySQL, serta pengaturan Swagger (SWAGGER_ENABLED, SWAGGER_ACCESS_KEY) di file .env.

3. Menjalankan Server
   ```Bash
# Mode development (watch)
yarn start:dev

# Build production
yarn build

# Menjalankan hasil build
yarn start:prod
    ```
Swagger OpenAPI & Endpoint Dasar
Swagger UI: http://localhost:3000/api/v1/docs (jika SWAGGER_ACCESS_KEY diatur, sertakan ?docsKey=<key> atau header x-swagger-key)

OpenAPI JSON: http://localhost:3000/api/v1/docs-json

Health Check: http://localhost:3000/api/v1/health

Scripts Penting
```Bash
yarn typecheck    # Cek tipe TypeScript
yarn lint         # Cek linting kode
yarn test         # Jalankan unit test
yarn build        # Compile aplikasi ke dist/
```
Git Workflow
main: Branch utama stabil / rilis.

development: Branch integrasi kerja harian.


---