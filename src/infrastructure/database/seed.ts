import 'dotenv/config';
import { DataSource } from 'typeorm';
import { seedDummyDevFolder } from './seeds/dummy-dev';
import { seedOwnerAccount } from './seeds/owner.seed';
import { seedRbacAndMenus } from './seeds/rbac.seed';

const dataSource = new DataSource({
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
    allowPublicKeyRetrieval:
      (process.env.DB_ALLOW_PUBLIC_KEY_RETRIEVAL ?? 'true').toLowerCase() ===
      'true',
  },
});

function shouldRunDummy(): boolean {
  return (
    process.argv.includes('--with-dummy') ||
    (process.env.SEED_WITH_DUMMY ?? '').toLowerCase() === 'true'
  );
}

async function runSeed(): Promise<void> {
  await dataSource.initialize();

  try {
    const withDummy = shouldRunDummy();

    await dataSource.transaction(async (manager) => {
      const roleMap = await seedRbacAndMenus(manager);
      const ownerRole = roleMap.get('owner');
      if (!ownerRole) {
        throw new Error('Role owner belum tersedia');
      }

      const ownerUser = await seedOwnerAccount(manager, ownerRole);

      if (withDummy) {
        await seedDummyDevFolder(manager, roleMap, ownerUser);
      }
    });

    console.log(
      withDummy
        ? 'Seed selesai (core + dummy-dev).'
        : 'Seed selesai (core saja).',
    );
  } finally {
    await dataSource.destroy();
  }
}

runSeed().catch((err) => {
  console.error('Seed gagal:', err);
  process.exit(1);
});
