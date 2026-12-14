import { Test } from '@nestjs/testing';
import { ActivityLogEntity } from '../entities/activity-log.entity';
import { ActivityLogRepository } from '../repositories/activity-log.repository';
import { ActivityLogService } from './activity-log.service';

describe('ActivityLogService', () => {
  let service: ActivityLogService;
  let repositoryMock: {
    createAndSave: jest.Mock;
    findPaginated: jest.Mock;
  };

  beforeEach(async () => {
    repositoryMock = {
      createAndSave: jest.fn(),
      findPaginated: jest.fn(),
    };

    const moduleRef = await Test.createTestingModule({
      providers: [
        ActivityLogService,
        { provide: ActivityLogRepository, useValue: repositoryMock },
      ],
    }).compile();

    service = moduleRef.get(ActivityLogService);
  });

  it('mencatat activity log dengan traceId eksplisit', async () => {
    const now = new Date('2026-12-14T11:23:00.000Z');
    const savedEntity: ActivityLogEntity = {
      id: 'act-1',
      action: 'order.created',
      entityType: 'order',
      entityId: 'ord-100',
      summary: 'Order baru dibuat',
      severity: 'info',
      traceId: 'trc_test_001',
      actorId: null,
      actorRole: null,
      actorLabel: null,
      metadata: { total: 500000 },
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    };

    repositoryMock.createAndSave.mockResolvedValue(savedEntity);

    const result = await service.record(
      {
        action: 'order.created',
        entityType: 'order',
        entityId: 'ord-100',
        summary: 'Order baru dibuat',
        severity: 'info',
        metadata: { total: 500000 },
      },
      'trc_test_001',
    );

    expect(repositoryMock.createAndSave).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'order.created',
        traceId: 'trc_test_001',
      }),
    );
    expect(result.id).toBe('act-1');
    expect(result.traceId).toBe('trc_test_001');
  });
});
