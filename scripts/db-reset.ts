import 'dotenv/config';
import { execSync } from 'node:child_process';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { DataSource } from 'typeorm';

// Sesuaikan path import ini dengan DataSource & seeder utama proyek kamu
import AppDataSource from '../src/infrastructure/database/data-source';
import { seedRbacAndMenus } from '../src/infrastructure/database/seeds/rbac.seed';

const PROJECT_ROOT = process.cwd();
const MIGRATIONS_DIR = path.resolve(
  PROJECT_ROOT,
  'src/infrastructure/database/migrations',
);
const DATA_SOURCE_REL_PATH = 'src/infrastructure/database/data-source.ts';
const SEED_SCRIPT_REL_PATH = 'src/infrastructure/database/seed.ts';

const WITH_DUMMY =
  process.argv.includes('--with-dummy') ||
  process.env.SEED_DUMMY === 'true' ||
  process.env.SEED_DUMMY === '1';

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

function getCleanEnv(): NodeJS.ProcessEnv {
  const cleanEnv = { ...process.env };
  for (const key of Object.keys(cleanEnv)) {
    if (key.startsWith('npm_config_')) {
      delete cleanEnv[key];
    }
  }
  return cleanEnv;
}

function getTsNodeBin(): string {
  return path.join(
    PROJECT_ROOT,
    'node_modules',
    '.bin',
    process.platform === 'win32' ? 'ts-node.cmd' : 'ts-node',
  );
}

function runTypeormCli(args: string): void {
  const tsNodeBin = getTsNodeBin();
  const typeormCli = path.join(PROJECT_ROOT, 'node_modules', 'typeorm', 'cli.js');

  execSync(
    `"${tsNodeBin}" -r tsconfig-paths/register "${typeormCli}" ${args}`,
    {
      cwd: PROJECT_ROOT,
      stdio: 'inherit',
      env: getCleanEnv(),
    },
  );
}

function runSeedScript(withDummy: boolean): void {
  const tsNodeBin = getTsNodeBin();
  const dummyFlag = withDummy ? ' --with-dummy' : '';

  execSync(
    `"${tsNodeBin}" -r tsconfig-paths/register "${SEED_SCRIPT_REL_PATH}"${dummyFlag}`,
    {
      cwd: PROJECT_ROOT,
      stdio: 'inherit',
      env: {
        ...getCleanEnv(),
        ...(withDummy ? { SEED_DUMMY: 'true' } : {}),
      },
    },
  );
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
  runTypeormCli(
    `migration:generate "${migrationTarget}" -d "${DATA_SOURCE_REL_PATH}"`,
  );

  // Jalankan migration yang baru dibuat
  runTypeormCli(`migration:run -d "${DATA_SOURCE_REL_PATH}"`);

  console.log(
    `[4/4] Menjalankan seeder (${WITH_DUMMY ? 'dengan dummy data' : 'standar'})...`,
  );

  // Jika seed.ts sudah mengurus RBAC + dummy data sendiri, panggil runSeedScript(WITH_DUMMY).
  // Kalau seed.ts belum memuat seedRbacAndMenus, pastikan seedRbacAndMenus dipanggil di dalam seed.ts.
  runSeedScript(WITH_DUMMY);
  void seedRbacAndMenus;

  console.log('Alur reset database selesai.');
}

run().catch((err) => {
  console.error('Gagal menjalankan db:reset:', err);
  process.exit(1);
});