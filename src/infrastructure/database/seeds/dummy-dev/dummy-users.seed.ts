import { EntityManager } from 'typeorm';
import { hashPassword } from '@common/utils/hash.util';
import { RoleEntity } from '@modules/rbac/entities/role.entity';
import { UserEntity } from '@modules/users/entities/user.entity';

interface DummyAccountSpec {
  email: string;
  username: string;
  fullName: string;
  phoneNumber: string;
  roleCode: string;
  password: string;
}

const DUMMY_ACCOUNTS: DummyAccountSpec[] = [
  {
    email: 'admin.dev@corvyn.local',
    username: 'admin.dev',
    fullName: 'Admin Dev',
    phoneNumber: '+6281200002222',
    roleCode: 'admin',
    password: 'AdminDev123!',
  },
  {
    email: 'team.dev@corvyn.local',
    username: 'team.dev',
    fullName: 'Tim Corvyn Dev',
    phoneNumber: '+6281200001111',
    roleCode: 'team_member',
    password: 'TeamDev123!',
  },
  {
    email: 'client.dev@corvyn.local',
    username: 'client.dev',
    fullName: 'Client Order Dev',
    phoneNumber: '+6281200003333',
    roleCode: 'client',
    password: 'ClientDev123!',
  },
];

export async function seedDummyUsers(
  manager: EntityManager,
  roleMap: Map<string, RoleEntity>,
): Promise<UserEntity[]> {
  const userRepo = manager.getRepository(UserEntity);
  const createdOrExisting: UserEntity[] = [];

  for (const spec of DUMMY_ACCOUNTS) {
    const role = roleMap.get(spec.roleCode);
    if (!role) {
      continue;
    }

    let user = await userRepo.findOne({ where: { email: spec.email } });
    if (!user) {
      user = await userRepo.save(
        userRepo.create({
          email: spec.email,
          username: spec.username,
          fullName: spec.fullName,
          phoneNumber: spec.phoneNumber,
          passwordHash: hashPassword(spec.password),
          authProvider: 'local',
          isActive: true,
          roleId: role.id,
          role,
        }),
      );
    } else {
      let dirty = false;
      if (!user.username) {
        user.username = spec.username;
        dirty = true;
      }
      if (!user.phoneNumber) {
        user.phoneNumber = spec.phoneNumber;
        dirty = true;
      }
      if (dirty) {
        user = await userRepo.save(user);
      }
    }
    createdOrExisting.push(user);
  }

  return createdOrExisting;
}
