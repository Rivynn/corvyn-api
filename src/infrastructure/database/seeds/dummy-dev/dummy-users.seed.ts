import * as crypto from 'node:crypto';
import { faker } from '@faker-js/faker';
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

const CORE_DUMMY_ACCOUNTS: DummyAccountSpec[] = [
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

const RANDOM_ROLE_POOL = ['client', 'team_member', 'admin'] as const;

function buildFakerUserSpec(index: number): DummyAccountSpec {
  const firstName = faker.person.firstName();
  const lastName = faker.person.lastName();
  const fullName = `${firstName} ${lastName}`;
  const cleanHandle = faker.internet
    .username({ firstName, lastName })
    .replace(/[^a-zA-Z0-9._]/g, '_')
    .toLowerCase();
  const shortHash = crypto.randomBytes(2).toString('hex');
  const seq = index + 1;
  const digits = faker.string.numeric({ length: 9, allowLeadingZeros: false });

  return {
    email: `${cleanHandle}.${seq}.${shortHash}@faker.corvyn.local`,
    username: `${cleanHandle.slice(0, 18)}_${seq}_${shortHash}`,
    fullName,
    phoneNumber: `+628${digits}`,
    roleCode: faker.helpers.arrayElement(RANDOM_ROLE_POOL),
    password: 'DummyUser123!',
  };
}

export async function seedDummyUsers(
  manager: EntityManager,
  roleMap: Map<string, RoleEntity>,
  targetCount = 100,
): Promise<UserEntity[]> {
  const userRepo = manager.getRepository(UserEntity);
  const createdOrExisting: UserEntity[] = [];
  const seenEmails = new Set<string>();
  const defaultDummyPasswordHash = hashPassword('DummyUser123!');

  for (const spec of CORE_DUMMY_ACCOUNTS) {
    if (createdOrExisting.length >= targetCount) break;
    const role = roleMap.get(spec.roleCode);
    if (!role) continue;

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
    }

    seenEmails.add(user.email.toLowerCase());
    createdOrExisting.push(user);
  }

  const batchToSave: UserEntity[] = [];
  let attempt = 0;
  const maxAttempts = targetCount * 5;

  while (
    createdOrExisting.length + batchToSave.length < targetCount &&
    attempt < maxAttempts
  ) {
    attempt++;
    const spec = buildFakerUserSpec(attempt);
    const emailKey = spec.email.toLowerCase();
    if (seenEmails.has(emailKey)) continue;

    const role =
      roleMap.get(spec.roleCode) ??
      roleMap.get('client') ??
      Array.from(roleMap.values())[0];
    if (!role) break;

    const existing = await userRepo.findOne({ where: { email: spec.email } });
    if (existing) {
      seenEmails.add(existing.email.toLowerCase());
      createdOrExisting.push(existing);
      continue;
    }

    seenEmails.add(emailKey);
    batchToSave.push(
      userRepo.create({
        email: spec.email,
        username: spec.username,
        fullName: spec.fullName,
        phoneNumber: spec.phoneNumber,
        passwordHash: defaultDummyPasswordHash,
        authProvider: 'local',
        isActive: true,
        roleId: role.id,
        role,
      }),
    );
  }

  for (let i = 0; i < batchToSave.length; i += 50) {
    const savedChunk = await userRepo.save(batchToSave.slice(i, i + 50));
    createdOrExisting.push(...savedChunk);
  }

  return createdOrExisting;
}
