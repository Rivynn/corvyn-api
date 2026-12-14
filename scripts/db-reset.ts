import 'dotenv/config';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { execSync } from 'node:child_process';
import { DataSource } from 'typeorm';

// Sesuaikan path import ini dengan DataSource & seeder utama proyek kamu
import AppDataSource from '../src/infrastructure/database/data-source';
import { seedRbacAndMenus } from '../src/infrastructure/database/seeds/rbac.seed';

const MIGRATIONS_DIR = path.resolve(process.cwd(), 'src/infrastructure/database/migrations');

function clearGeneratedMigrations(dirPath: string): void {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
    return;
  }

  for (const entry of fs.readdirSync(dirPath)) {
    const fullPath = path.join(dirPath, entry);
    const stat = fs.statSync(fullPath);

    // Pertahankan file .gitkeep jika ada; hapus file/folder migration lama
    if (entry === '.gitkeep') {
      continue;
    }

    if (stat.isDirectory()) {
      fs.rmSync(fullPath, { recursive: true, force: true });
    } else {
      fs.unlinkSync(fullPath);
    }
  }
}

async function dropAllTables(dataSource: DataSource): Promise<void> {
  const queryRunner = dataSource.createQueryRunner();
  await queryRunner.connect();

  try {
    // Untuk MySQL / MariaDB: matikan foreign key checks agar drop semua tabel lancar
    await queryRunner.query('SET FOREIGN_KEY_CHECKS = 0');
    await queryRunner.clearDatabase();
    await queryRunner.query('SET FOREIGN_KEY_CHECKS = 1');
  } finally {
    await queryRunner.release();
  }
}

async function run(): Promise<void> {
  const ds = AppDataSource;

  console.log('[1/4] Menghubungkan ke database & drop seluruh tabel...');
  await ds.initialize();
  try {
    await dropAllTables(ds);
    console.log('      Seluruh tabel berhasil di-drop.');
  } finally {
    await ds.destroy();
  }

  console.log('[2/4] Menghapus seluruh file migration lama...');
  clearGeneratedMigrations(MIGRATIONS_DIR);
  console.log(`      Folder dibersihkan: ${MIGRATIONS_DIR}`);

  console.log('[3/4] Generate migration baru & menjalankannya...');
  const migrationTarget = path.join(
    MIGRATIONS_DIR,
    `AutoInit_${Date.now()}`,
  );

  // Generate migration dari entity TypeORM
  execSync(
    `npx typeorm-ts-node-commonjs migration:generate "${migrationTarget}" -d src/infrastructure/database/data-source.ts`,
    { stdio: 'inherit' },
  );

  // Jalankan migration yang baru dibuat
  execSync(
    `npx typeorm-ts-node-commonjs migration:run -d src/infrastructure/database/data-source.ts`,
    { stdio: 'inherit' },
  );

  console.log('[4/4] Menjalankan seeder RBAC, default config & dummy data...');
  await ds.initialize();
  try {
    await ds.transaction(async (manager) => {
      await seedRbacAndMenus(manager);
      // Panggil fungsi seeder / dummy seed lain di sini jika sudah dibuat, contoh:
      // await seedDefaultAppConfig(manager);
      // await seedDefaultCmsSections(manager);
      // await seedDummyData(manager);
    });
    console.log('      Seeding selesai.');
  } finally {
    await ds.destroy();
  }

  console.log('Alur reset database selesai.');
}

run().catch((err) => {
  console.error('Gagal menjalankan db:reset:', err);
  process.exit(1);
});