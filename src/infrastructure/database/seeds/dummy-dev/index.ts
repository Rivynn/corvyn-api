import { EntityManager } from 'typeorm';
import { RoleEntity } from '@modules/rbac/entities/role.entity';
import { UserEntity } from '@modules/users/entities/user.entity';
import { seedDummyActivityLogs } from './dummy-activity-logs.seed';
import { seedDummyUsers } from './dummy-users.seed';
import { seedDummyProfilesAndPortfolio } from '@infrastructure/database/seeds/dummy-dev/profile-portfolio.seed';

export async function seedDummyDevFolder(
  manager: EntityManager,
  roleMap: Map<string, RoleEntity>,
  ownerUser: UserEntity,
): Promise<void> {
  await seedDummyUsers(manager, roleMap);
  await seedDummyActivityLogs(manager, ownerUser);
  await seedDummyProfilesAndPortfolio(manager);
}
