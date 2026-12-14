import { EntityManager } from 'typeorm';
import { ActivityLogEntity } from '@modules/activity-log/entities/activity-log.entity';
import { UserEntity } from '@modules/users/entities/user.entity';

export async function seedDummyActivityLogs(
  manager: EntityManager,
  ownerUser: UserEntity,
): Promise<void> {
  const repo = manager.getRepository(ActivityLogEntity);
  const entityId = 'dummy-dev-bootstrap-001';

  const existing = await repo.findOne({
    where: { entityType: 'dummy_dev', entityId },
  });

  if (existing) {
    return;
  }

  await repo.save(
    repo.create({
      action: 'dev.dummy_data.seeded',
      entityType: 'dummy_dev',
      entityId,
      summary: 'Seed data dummy environment development siap digunakan',
      severity: 'info',
      traceId: 'trc_dummy_dev_001',
      actorId: ownerUser.id,
      actorRole: ownerUser.role?.code ?? 'owner',
      actorLabel: ownerUser.ownerLabel ?? ownerUser.fullName,
      metadata: { environment: 'development' },
    }),
  );
}
