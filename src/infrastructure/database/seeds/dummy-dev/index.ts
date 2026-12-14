import { EntityManager } from 'typeorm';
import { StorageAdapter } from '@infrastructure/adapters/storage.adapter';
import { seedDummyProfilesAndPortfolio } from '@infrastructure/database/seeds/dummy-dev/profile-portfolio.seed';
import { RoleEntity } from '@modules/rbac/entities/role.entity';
import { UserEntity } from '@modules/users/entities/user.entity';
import { seedDummyActivityLogs } from './dummy-activity-logs.seed';
import { seedDummyFiles } from './files.dummy.seed';
import { seedDummyNotificationsAndDevices } from './notifications.dummy.seed';
import { seedDummyUsers } from './dummy-users.seed';

export interface SeedDummyDevOptions {
  fileCount?: number;
  notificationCount?: number;
  devicesPerUser?: number;
  writePhysicalFiles?: boolean;
  storageAdapter?: StorageAdapter;
}

export async function seedDummyDevFolder(
  manager: EntityManager,
  roleMap: Map<string, RoleEntity>,
  ownerUser: UserEntity,
  options?: SeedDummyDevOptions,
): Promise<void> {
  await seedDummyUsers(manager, roleMap);
  await seedDummyActivityLogs(manager, ownerUser);
  await seedDummyProfilesAndPortfolio(manager);

  const users = await manager.getRepository(UserEntity).find();
  const targetUsers = users.length > 0 ? users : [ownerUser];

  await seedDummyFiles(manager, targetUsers, {
    count: options?.fileCount ?? 25,
    writePhysicalFiles: options?.writePhysicalFiles ?? true,
    storageAdapter: options?.storageAdapter,
  });

  await seedDummyNotificationsAndDevices(manager, targetUsers, {
    notificationCount: options?.notificationCount ?? 30,
    devicesPerUser: options?.devicesPerUser ?? 2,
  });
}
