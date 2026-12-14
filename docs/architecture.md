# README Arsitektur & Modul — Corvyn Core API (NestJS)

Dokumen ini menjadi panduan rujukan teknis (termasuk untuk *AI code generator* dan *solo developer*) untuk membangun backend **Corvyn / Corvyn Home** menggunakan **NestJS**, **TypeORM (Repository Pattern)**, **MySQL**, **Zod**, **Google OAuth**, **JWT + Token Rotation**, **RBAC + Scope/Menu Access**, **SSE**, **Pino Logging**, **Swagger OpenAPI**, dan **Jest Testing**.

Tujuan utamanya adalah menjaga kode tetap **modular**, **tidak gemuk (*anti-spaghetti*)**, memiliki **tanggung jawab lapisan yang tegas**, **mudah diuji**, serta **siap berkembang** dari *modular monolith* menuju *microservice* dan ekspansi *client* eksternal.

---

## 1. Prinsip Arsitektur & Design Pattern

1. **Modular Monolith dengan Batas Domain Jelas:** Setiap fitur bisnis berdiri sebagai modul terpisah di `src/modules/`. Komunikasi lintas-modul diutamakan lewat *domain event* (`EventEmitter2`), *public contract/interface*, atau *adapter/port*—hindari saling impor *repository* internal modul lain secara acak.
2. **Layered Responsibility (Anti-Gemuk):**
* **Controller:** Hanya mengurus *routing*, *HTTP status/headers/cookies*, *DTO/Zod boundary*, *guards/decorators*, lalu mendelegasikan ke *Application/Domain Service*. Tidak ada SQL/TypeORM atau logika bisnis berat di *controller*.
* **Service (Application & Domain Logic):** Mengurus *workflow*, *state machine*, *authorization/scope* per *role/actor*, transaksi lintas-entitas, dan emisi *domain event*. Pecah menjadi *sub-service* bila satu *service* mulai membengkak.
* **Repository (Data Access Layer):** Membungkus TypeORM (`Repository<Entity>` & `DataSource.transaction()`) agar detail *query*, *join*, *pagination*, *row-level filtering*, dan *mapping* *persistence* terpusat dan mudah di-*mock* saat *unit test*.
* **DTO, Schema & Types:** Menggunakan **Zod** sebagai *single source of truth* validasi input/output, diturunkan menjadi tipe TypeScript (`z.infer`) dan skema **Swagger OpenAPI**.
* **Listeners / Workers:** Menangani efek samping *asynchronous* (SSE *dispatch*, *audit log*, *gamification XP*, *push notification* Android/FCM) tanpa memperlambat *HTTP response*.


3. **Design Pattern yang Diterapkan:**
* **Repository Pattern:** Isolasi akses data TypeORM per *aggregate/entity* utama.
* **Adapter / Port Pattern:** Membungkus dependensi eksternal (`GoogleOAuthAdapter`, `TokenStorageAdapter`, `RealtimeEmitterAdapter`, `NotificationAdapter` di masa depan) supaya perubahan *SDK* tidak merusak *domain service*.
* **Strategy / Policy Pattern:** Menentukan *data scope*, *field masking*, dan *menu/navigation policy* berdasarkan *role* & konteks aktor (`OWNER`, `ADMIN`, `WEB_STEWARD`, `TEAM`, `WORKER`, serta kesiapan `CLIENT`).
* **State Machine Pattern:** Mengontrol transisi status (misalnya status *order* atau *task*) agar perubahan status selalu valid dan tercatat riwayatnya.
* **Event-Driven / Observer Pattern:** Memisahkan aksi utama dari efek samping lintas-modul menggunakan `EventEmitter2` (dan mempermudah migrasi ke *message broker* seperti RabbitMQ/Kafka bila suatu saat dipecah ke *microservice*).



---

## 2. Pemisahan Role, Dashboard, Menu & Pengembangan Client

Sistem dirancang agar batas hak akses dan data tegas sejak di *backend* (`Service` & `Repository`), bukan sekadar menyembunyikan tombol/menu di *frontend* (**Next.js + Vuexy** atau aplikasi **Android**):

* **`OWNER`:** Pemilik penuh sistem & portofolio/bisnis internal. Akses penuh ke seluruh *workspace*, *order*, konfigurasi tim (maksimal 50 user internal), *audit log*, dan data sensitif.
* **`ADMIN`:** Pengelola operasional harian & portofolio internal keseluruhan sesuai mandat. Akses luas ke manajemen *order*, penugasan tim/worker, *workspace*, dan *vault* internal, dengan batas pengaturan kepemilikan/sistem tingkat tinggi bila dipisahkan dari `OWNER`.
* **`WEB_STEWARD` (Pengurus Web Owner / Orang Kepercayaan Owner):** Peran khusus pengurus konten/portofolio/katalog/informasi web *owner*. Fokus pada pengelolaan konten portofolio, katalog layanan/produk, dan pembaruan web yang diizinkan—tanpa harus membuka seluruh pengaturan inti *owner* atau data sensitif yang tidak relevan.
* **`TEAM`:** Anggota tim internal. Melihat dan mengerjakan *task*/proyek yang relevan dengan penugasan/timnya, mengakses *knowledge/vault* yang diizinkan, serta melihat informasi *order/job* sesuai *scope* tugasnya (dengan *masking* *field* finansial/sensitif bila bukan `OWNER`/`ADMIN`).
* **`WORKER`:** Pelaksana tugas/pekerjaan spesifik. Fokus ke daftar *job/task* yang di-*assign* kepadanya, pembaruan progres kerja, *XP/gamification* pribadi, dan panduan kerja terkait.
* **`CLIENT` (Kesiapan Pengembangan Berikutnya):** Disiapkan pada *enum* *role* & *policy layer* sejak awal agar ke depan klien eksternal bisa melacak *order*/proyek miliknya sendiri (`ownerId` / `clientId` strict row-level isolation) tanpa merombak arsitektur inti.

> **Aturan Menu Dinamis:** Backend menyediakan *endpoint* navigasi/profil terautentikasi (misalnya `GET /me/navigation`) yang mengembalikan daftar menu & *permissions* sesuai *role* aktif. **Next.js (Vuexy)** dan **Android** me-render menu dari respons tersebut, sementara setiap *endpoint* data tetap memvalidasi *role* (`@Roles()`) dan memfilter baris/kolom data di `Service` & `Repository`.

---

## 3. Hierarki Folder Lengkap

```text
corvyn-api/
├── src/
│   ├── main.ts                                   # Bootstrap, Pino logger, CORS, cookie-parser, Swagger OpenAPI
│   ├── app.module.ts                             # Root module, global pipes/filters/interceptors, event emitter
│   │
│   ├── config/                                   # Konfigurasi & validasi environment variables
│   │   ├── env.schema.ts                         # Skema Zod validasi env saat startup
│   │   ├── app.config.ts                         # Port, prefix, CORS origins, environment
│   │   ├── database.config.ts                    # Konfigurasi MySQL & TypeORM
│   │   ├── auth.config.ts                        # Secret/TTL JWT, cookie policy, Google OAuth config
│   │   └── swagger.config.ts                     # Metadata OpenAPI, bearer/cookie auth, response envelope
│   │
│   ├── common/                                   # Artefak teknis lintas-modul (bebas business logic domain)
│   │   ├── contracts/                            # Kontrak umum: pagination, meta, trace, actor context
│   │   │   ├── actor.type.ts                     # Tipe ActiveActor (userId, role, sessionId, clientType)
│   │   │   ├── pagination.schema.ts              # Skema Zod query pagination & sorting
│   │   │   └── api-response.type.ts              # Format standar meta, traceId, error, pagination
│   │   ├── decorators/                           # Custom decorators NestJS
│   │   │   ├── public.decorator.ts               # @Public() untuk bypass JwtAuthGuard
│   │   │   ├── roles.decorator.ts                # @Roles(...) & definisi RoleEnum
│   │   │   ├── current-actor.decorator.ts        # @CurrentActor() mengambil actor terautentikasi
│   │   │   └── trace-id.decorator.ts             # @TraceId() mengambil correlation/trace ID request
│   │   ├── guards/                               # Guard keamanan request
│   │   │   ├── jwt-auth.guard.ts                 # Validasi access token (Bearer / cookie)
│   │   │   └── roles.guard.ts                    # Validasi role aktor terhadap @Roles()
│   │   ├── interceptors/                         # Interceptor lintas-request
│   │   │   ├── trace-meta.interceptor.ts         # Menyiapkan traceId, requestId, duration & meta headers
│   │   │   └── response-envelope.interceptor.ts  # Membungkus response sukses dengan meta & trace konsisten
│   │   ├── filters/                              # Exception filter global
│   │   │   └── global-exception.filter.ts        # Menangani ZodError, HttpException & error tak terduga
│   │   ├── pipes/                                # Pipe validasi & transformasi
│   │   │   └── zod-validation.pipe.ts            # Validasi payload/query/param memakai skema Zod
│   │   └── utils/                                # Helper teknis murni (tanpa dependensi domain)
│   │       ├── hash.util.ts                      # Hashing/verifikasi token & secret
│   │       └── date.util.ts                      # Helper tanggal & TTL
│   │
│   ├── infrastructure/                           # Koneksi infra & adapter pihak ketiga
│   │   ├── database/
│   │   │   ├── database.module.ts                # TypeOrmModule.forRootAsync() untuk MySQL
│   │   │   ├── data-source.ts                    # CLI DataSource untuk TypeORM migration & seed
│   │   │   └── migrations/                       # File migrasi skema MySQL berurutan
│   │   ├── logger/
│   │   │   └── logger.module.ts                  # Konfigurasi nestjs-pino + redaction header sensitif
│   │   ├── adapters/                             # Adapter pembungkus layanan eksternal (mudah diganti)
│   │   │   ├── google-oauth.adapter.ts           # Verifikasi Google ID token & pertukaran OAuth code/profile
│   │   │   ├── token-cookie.adapter.ts           # Set/clear HttpOnly refresh cookie untuk Web Next.js
│   │   │   └── event-bus.adapter.ts              # Wrapper EventEmitter2 (siap diarahkan ke broker bila perlu)
│   │   └── health/
│   │       ├── health.controller.ts              # Endpoint pengecekan kesehatan API & koneksi MySQL
│   │       └── health.module.ts
│   │
│   ├── modules/                                  # Modul domain bisnis (Bounded Contexts)
│   │   ├── auth/                                 # Autentikasi, Google OAuth (Web & Android), Token Rotation
│   │   │   ├── auth.module.ts
│   │   │   ├── controllers/
│   │   │   │   └── auth.controller.ts
│   │   │   ├── services/
│   │   │   │   ├── auth.service.ts
│   │   │   │   ├── google-auth.service.ts
│   │   │   │   ├── token-rotation.service.ts
│   │   │   │   └── auth.service.spec.ts
│   │   │   ├── strategies/
│   │   │   │   ├── jwt.strategy.ts
│   │   │   │   └── google.strategy.ts
│   │   │   ├── repositories/
│   │   │   │   └── refresh-token.repository.ts
│   │   │   ├── entities/
│   │   │   │   └── refresh-token.entity.ts
│   │   │   ├── dto/
│   │   │   │   ├── google-mobile-auth.dto.ts
│   │   │   │   ├── refresh-token.dto.ts
│   │   │   │   └── auth-session.dto.ts
│   │   │   └── types/
│   │   │       └── auth.types.ts
│   │   │
│   │   ├── users/                                # Manajemen akun internal (max 50), role & status aktif
│   │   │   ├── users.module.ts
│   │   │   ├── controllers/
│   │   │   │   └── users.controller.ts
│   │   │   ├── services/
│   │   │   │   ├── users.service.ts
│   │   │   │   └── users.service.spec.ts
│   │   │   ├── repositories/
│   │   │   │   └── users.repository.ts
│   │   │   ├── entities/
│   │   │   │   └── user.entity.ts
│   │   │   ├── dto/
│   │   │   │   ├── create-user.dto.ts
│   │   │   │   ├── update-user-role.dto.ts
│   │   │   │   └── user-response.dto.ts
│   │   │   └── types/
│   │   │       └── user.types.ts
│   │   │
│   │   ├── access-control/                       # RBAC permission policy, data scope & menu dinamis per role
│   │   │   ├── access-control.module.ts
│   │   │   ├── controllers/
│   │   │   │   └── navigation.controller.ts      # GET /me/navigation & hak akses menu per role
│   │   │   ├── services/
│   │   │   │   ├── menu-policy.service.ts        # Menyusun menu untuk OWNER, ADMIN, WEB_STEWARD, TEAM, WORKER
│   │   │   │   ├── data-scope.service.ts         # Aturan scope & masking field per role
│   │   │   │   └── menu-policy.service.spec.ts
│   │   │   ├── dto/
│   │   │   │   └── navigation-response.dto.ts
│   │   │   └── types/
│   │   │       └── access-control.types.ts
│   │   │
│   │   ├── portfolio-catalog/                    # Katalog layanan/produk & konten web (dikelola OWNER/ADMIN/WEB_STEWARD)
│   │   │   ├── portfolio-catalog.module.ts
│   │   │   ├── controllers/
│   │   │   │   └── catalog.controller.ts
│   │   │   ├── services/
│   │   │   │   ├── catalog.service.ts
│   │   │   │   └── catalog.service.spec.ts
│   │   │   ├── repositories/
│   │   │   │   └── catalog.repository.ts
│   │   │   ├── entities/
│   │   │   │   └── catalog-item.entity.ts
│   │   │   ├── dto/
│   │   │   │   ├── upsert-catalog-item.dto.ts
│   │   │   │   └── catalog-item-response.dto.ts
│   │   │   └── types/
│   │   │       └── catalog.types.ts
│   │   │
│   │   ├── orders/                               # Alur order masuk, tracking, state machine & scope per role
│   │   │   ├── orders.module.ts
│   │   │   ├── controllers/
│   │   │   │   └── orders.controller.ts
│   │   │   ├── services/
│   │   │   │   ├── orders.service.ts
│   │   │   │   ├── order-state-machine.service.ts
│   │   │   │   └── orders.service.spec.ts
│   │   │   ├── repositories/
│   │   │   │   └── orders.repository.ts
│   │   │   ├── entities/
│   │   │   │   ├── order.entity.ts
│   │   │   │   └── order-status-log.entity.ts
│   │   │   ├── listeners/
│   │   │   │   └── order-events.listener.ts      # Memicu event realtime SSE & notifikasi lanjutan
│   │   │   ├── dto/
│   │   │   │   ├── submit-order.dto.ts
│   │   │   │   ├── transition-order-status.dto.ts
│   │   │   │   └── order-response.dto.ts
│   │   │   └── types/
│   │   │       └── order.types.ts
│   │   │
│   │   ├── workspace/                            # Proyek & task internal (OWNER, ADMIN, TEAM, WORKER)
│   │   │   ├── workspace.module.ts
│   │   │   ├── controllers/
│   │   │   │   └── tasks.controller.ts
│   │   │   ├── services/
│   │   │   │   ├── tasks.service.ts
│   │   │   │   └── tasks.service.spec.ts
│   │   │   ├── repositories/
│   │   │   │   └── tasks.repository.ts
│   │   │   ├── entities/
│   │   │   │   └── task.entity.ts
│   │   │   ├── listeners/
│   │   │   │   └── task-events.listener.ts
│   │   │   ├── dto/
│   │   │   │   ├── create-task.dto.ts
│   │   │   │   ├── update-task-status.dto.ts
│   │   │   │   └── task-response.dto.ts
│   │   │   └── types/
│   │   │       └── task.types.ts
│   │   │
│   │   ├── gamification/                         # Poin/XP, level & progres motivasi berbasis event
│   │   │   ├── gamification.module.ts
│   │   │   ├── controllers/
│   │   │   │   └── gamification.controller.ts
│   │   │   ├── services/
│   │   │   │   ├── xp.service.ts
│   │   │   │   └── xp.service.spec.ts
│   │   │   ├── repositories/
│   │   │   │   └── xp-ledger.repository.ts
│   │   │   ├── entities/
│   │   │   │   └── xp-ledger.entity.ts
│   │   │   ├── listeners/
│   │   │   │   └── gamification-events.listener.ts
│   │   │   ├── dto/
│   │   │   │   └── xp-summary-response.dto.ts
│   │   │   └── types/
│   │   │       └── gamification.types.ts
│   │   │
│   │   ├── vault/                                # Digital library, catatan & jurnal (terkontrol role/ownership)
│   │   │   ├── vault.module.ts
│   │   │   ├── controllers/
│   │   │   │   └── vault-notes.controller.ts
│   │   │   ├── services/
│   │   │   │   ├── vault-notes.service.ts
│   │   │   │   └── vault-notes.service.spec.ts
│   │   │   ├── repositories/
│   │   │   │   └── vault-notes.repository.ts
│   │   │   ├── entities/
│   │   │   │   └── vault-note.entity.ts
│   │   │   ├── dto/
│   │   │   │   ├── upsert-vault-note.dto.ts
│   │   │   │   └── vault-note-response.dto.ts
│   │   │   └── types/
│   │   │       └── vault.types.ts
│   │   │
│   │   └── realtime/                             # SSE stream live update terfilter per role & user
│   │       ├── realtime.module.ts
│   │       ├── controllers/
│   │       │   └── sse.controller.ts
│   │       ├── services/
│   │       │   ├── realtime-stream.service.ts
│   │       │   └── realtime-stream.service.spec.ts
│   │       └── types/
│   │           └── realtime.types.ts
│   │
│   └── database/
│       └── seed.ts                               # Seed awal (akun OWNER, role/menu baseline, katalog contoh)
│
├── test/                                         # Integration & E2E test suite (Supertest + Test DB)
│   ├── jest-e2e.json
│   ├── setup-e2e.ts
│   ├── auth-rbac.e2e-spec.ts
│   └── orders-realtime.e2e-spec.ts
│
├── .env.example
├── nest-cli.json
├── package.json
├── tsconfig.json
└── README.md

```

---

## 4. Ringkasan Tanggung Jawab Tiap Modul

| Modul | Fokus Utama | Pemisahan Role & Akses |
| --- | --- | --- |
| `auth` | Login Google OAuth (Web Next.js via `HttpOnly` refresh cookie & Android via token JSON), refresh token rotation, logout/revoke | Validasi identitas & sesi; mengikat *role* & status aktif *user* ke *payload* token |
| `users` | Data *user* internal (maks 50), assign *role*, aktivasi/nonaktivasi akun | `OWNER` / `ADMIN` mengelola akun tim; user biasa hanya melihat/mengubah profil sendiri |
| `access-control` | Pemetaan *role* → *permissions*, *data scope*, dan daftar menu dinamis (`GET /me/navigation`) | Menghasilkan menu berbeda untuk `OWNER`, `ADMIN`, `WEB_STEWARD`, `TEAM`, `WORKER`, serta kesiapan `CLIENT` |
| `portfolio-catalog` | Katalog produk/jasa & konten portofolio web | `OWNER`, `ADMIN`, dan `WEB_STEWARD` mengelola konten/katalog; publik/klien hanya membaca data terpublikasi |
| `orders` | Pengajuan *order*, *tracking code*, *state machine* status, riwayat status, & *domain event* | `OWNER`/`ADMIN` lihat semua & kelola; `TEAM` sesuai penugasan/scope; `WORKER` sesuai job yang di-assign; `CLIENT` (kelak) hanya milik sendiri |
| `workspace` | Manajemen proyek & *task* internal | `OWNER`/`ADMIN` kelola penuh; `TEAM` kelola/lihat *task* tim/proyek; `WORKER` fokus pada *task* miliknya |
| `gamification` | Pencatatan XP/poin & progres dari *event* domain | Melihat progres sendiri (atau ringkasan tim untuk `OWNER`/`ADMIN`) |
| `vault` | *Digital library*, catatan teknis/SOP & jurnal | Memisahkan catatan pribadi/jurnal (`userId`) vs dokumen tim/SOP (`visibility` & `role`) |
| `realtime` | *Server-Sent Events* (`@Sse()`) + *heartbeat* | Menyaring *event* (`ORDER_CREATED`, `ORDER_STATUS_CHANGED`, `TASK_ASSIGNED`, dll.) sesuai *role* & `userId` *subscriber* |

---

## 5. Standar Validasi (Zod), Tipe & Response Envelope (Trace + Meta)

### A. Zod + Tipe TypeScript + DTO

* Setiap *DTO* mendefinisikan **Zod schema** terlebih dahulu, lalu mengekspor:
1. Tipe TypeScript (`export type SubmitOrderInput = z.infer<typeof SubmitOrderSchema>;`)
2. Kelas DTO NestJS (`class SubmitOrderDto extends createZodDto(SubmitOrderSchema) {}`) agar validasi *runtime* dan dokumentasi **Swagger OpenAPI** selalu selaras.


* Hindari memakai `any` pada *DTO*, *service input*, dan *repository*; gunakan tipe eksplisit, *union/enum*, dan *interface/type* yang jelas.

### B. Standar Trace & Meta pada Response API & Swagger OpenAPI

Setiap *request* membawa `traceId` / `requestId` (diambil dari header `x-trace-id` / `x-request-id` jika dikirim *client*, atau di-generate otomatis oleh `TraceMetaInterceptor` dan diteruskan ke **Pino logger** serta *response header* `X-Trace-Id`).

Struktur *envelope* respons yang konsisten memudahkan **Next.js** dan **Android** saat *parsing* data, *pagination*, maupun *debugging* error:

```json
{
  "success": true,
  "data": {},
  "meta": {
    "timestamp": "2026-12-14T07:28:00.000Z",
    "version": "v1",
    "pagination": {
      "page": 1,
      "limit": 20,
      "totalItems": 1,
      "totalPages": 1
    }
  },
  "trace": {
    "traceId": "trc_8f9c2b1a4d6e",
    "requestId": "req_8f9c2b1a4d6e",
    "durationMs": 14
  }
}

```

Format respons *error* (termasuk kegagalan validasi **Zod**, pelanggaran **RBAC**, dan *HTTP exception*) juga menyertakan `trace` dan `meta` agar mudah dilacak silang dengan *log* **Pino** di server:

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Validasi input gagal",
    "details": [
      { "path": "clientEmail", "message": "Format email tidak valid" }
    ]
  },
  "meta": {
    "timestamp": "2026-12-14T07:28:00.000Z",
    "version": "v1"
  },
  "trace": {
    "traceId": "trc_8f9c2b1a4d6e",
    "requestId": "req_8f9c2b1a4d6e",
    "durationMs": 5
  }
}

```

### C. Dokumentasi Swagger OpenAPI Profesional

* Aktifkan skema *security* ganda di OpenAPI: **Bearer JWT** (`access-token` untuk Next.js & Android) dan **Cookie Auth** (`refresh_token` untuk sesi *refresh* web).
* Dokumentasikan secara eksplisit *query/header* `X-Trace-Id`, contoh *payload* sukses & *error* (`400`, `401`, `403`, `404`, `422`, `500`), serta pengelompokan *tag* per modul (`Auth`, `Users`, `Navigation & RBAC`, `Catalog`, `Orders`, `Workspace`, `Gamification`, `Vault`, `Realtime SSE`).

---

## 6. Strategi Testing (`yarn test`)

* **Unit Test (`src/**/*.spec.ts`):** Menguji *service*, *state machine*, *menu/data scope policy*, dan *realtime filter* dengan *mock repository* TypeORM & *mock adapter/event bus* (cepat, deterministik, tanpa butuh koneksi MySQL).
* **E2E / Integration Test (`test/**/*.e2e-spec.ts`):** Menguji *endpoint* HTTP dengan `supertest`, validasi **Zod**, **Google OAuth / token rotation**, **RBAC per role** (`OWNER`, `ADMIN`, `WEB_STEWARD`, `TEAM`, `WORKER`), **SSE stream**, dan transaksi **TypeORM + MySQL** pada *database test* terpisah.

---

## 7. Panduan Penggunaan untuk AI Generator

Saat meminta *AI generator* menulis kode berdasarkan dokumen ini:

1. Sertakan bagian **Prinsip Arsitektur**, **Pemisahan Role**, **Hierarki Folder**, dan **Standar Validasi/Trace/Meta** di konteks prompt.
2. Minta pembuatan **satu modul atau satu lapisan per langkah** (misalnya: `access-control` dulu, lalu `auth` + `users`, lalu `orders` + `realtime`), lengkap dengan *Zod schema*, *TypeScript types*, *TypeORM entity & repository*, *service*, *controller + Swagger decorator*, dan *unit test (`*.spec.ts`)*.
3. Pastikan *AI generator* **tidak** menaruh *query* TypeORM langsung di *controller*, **tidak** memakai `any` sembarangan, dan **selalu** menerapkan *row-level/field scope* sesuai *role* di *service/repository*.