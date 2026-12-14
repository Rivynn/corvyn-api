import 'dotenv/config';
import { DataSource } from 'typeorm';

const allowPublicKeyRetrieval =
  (process.env.DB_ALLOW_PUBLIC_KEY_RETRIEVAL ?? 'true').toLowerCase() ===
  'true';

export default new DataSource({
  type: 'mysql',
  host: process.env.DB_HOST ?? '127.0.0.1',
  port: Number(process.env.DB_PORT ?? 3306),
  username: process.env.DB_USERNAME ?? 'root',
  password: process.env.DB_PASSWORD ?? '',
  database: process.env.DB_DATABASE ?? 'corvyn_db',
  entities: ['src/modules/**/*.entity.ts'],
  migrations: ['src/infrastructure/database/migrations/*.ts'],
  synchronize: false,
  extra: {
    allowPublicKeyRetrieval,
  },
});
