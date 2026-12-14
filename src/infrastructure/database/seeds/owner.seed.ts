import { EntityManager } from 'typeorm';
import { hashPassword } from '@common/utils/hash.util';
import { PasswordHistoryEntity } from '@modules/auth/entities/password-history.entity';
import { RoleEntity } from '@modules/rbac/entities/role.entity';
import { UserEntity } from '@modules/users/entities/user.entity';

interface OwnerSeedConfig {
  email: string;
  username: string;
  fullName: string;
  phoneNumber: string;
  ownerLabel: string;
  plainPassword: string;
}

function resolveOwnerSeedConfig(): OwnerSeedConfig {
  return {
    email: (process.env.OWNER_EMAIL ?? 'corvyn.owner@local.dev')
      .trim()
      .toLowerCase(),
    username: (process.env.OWNER_USERNAME ?? 'corvyn.owner')
      .trim()
      .toLowerCase(),
    fullName: (process.env.OWNER_NAME ?? 'Corvyn Owner').trim(),
    phoneNumber: (process.env.OWNER_PHONE ?? '6281200000000').trim(),
    ownerLabel: (process.env.OWNER_LABEL ?? 'Founder & Lead Builder').trim(),
    plainPassword: process.env.OWNER_PASSWORD ?? 'CorvynOwner123!',
  };
}

export async function seedOwnerAccount(
  manager: EntityManager,
  ownerRole: RoleEntity,
): Promise<UserEntity> {
  const userRepo = manager.getRepository(UserEntity);
  const pwdHistoryRepo = manager.getRepository(PasswordHistoryEntity);
  const config = resolveOwnerSeedConfig();

  let ownerUser = await userRepo.findOne({
    where: { roleId: ownerRole.id },
    relations: { role: true },
  });

  if (!ownerUser) {
    ownerUser = await userRepo.findOne({
      where: { email: config.email },
      relations: { role: true },
    });
  }

  if (!ownerUser) {
    const passwordHash = hashPassword(config.plainPassword);

    const created = userRepo.create({
      email: config.email,
      username: config.username,
      fullName: config.fullName,
      phoneNumber: config.phoneNumber,
      ownerLabel: config.ownerLabel,
      passwordHash,
      authProvider: 'local',
      isActive: true,
      roleId: ownerRole.id,
      role: ownerRole,
    });

    const savedOwner = await userRepo.save(created);

    await pwdHistoryRepo.save(
      pwdHistoryRepo.create({
        userId: savedOwner.id,
        passwordHash,
        changeReason: 'register',
        traceId: 'trc_seed_owner',
      }),
    );

    return savedOwner;
  }

  ownerUser.email = config.email;
  ownerUser.username = ownerUser.username || config.username;
  ownerUser.fullName = config.fullName;
  ownerUser.phoneNumber = ownerUser.phoneNumber || config.phoneNumber;
  ownerUser.ownerLabel = config.ownerLabel;
  ownerUser.isActive = true;
  ownerUser.roleId = ownerRole.id;
  ownerUser.role = ownerRole;

  return userRepo.save(ownerUser);
}
