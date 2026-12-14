import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { PaginatedResult } from '@common/contracts/pagination.schema';
import { paginateQueryBuilder } from '@common/utils/query.util';
import { BaseTypeormRepository } from '@infrastructure/database/base.repository';
import { ListNotificationsQueryInput } from '../dto/list-notifications.schema';
import { NotificationRecipientEntity } from '../entities/notification-recipient.entity';
import { NotificationEntity } from '../entities/notification.entity';

@Injectable()
export class NotificationsRepository extends BaseTypeormRepository<NotificationEntity> {
  constructor(
    @InjectRepository(NotificationEntity)
    repo: Repository<NotificationEntity>,
    @InjectRepository(NotificationRecipientEntity)
    private readonly recipientRepo: Repository<NotificationRecipientEntity>,
    private readonly dataSource: DataSource,
  ) {
    super(repo, 'Notification');
  }

  async createWithRecipients(input: {
    type: string;
    category: string;
    title: string;
    body: string;
    imageUrl?: string | null;
    actionUrl?: string | null;
    isBroadcast: boolean;
    createdByUserId?: string | null;
    data?: Record<string, string>;
    recipientUserIds: string[];
  }): Promise<{
    notification: NotificationEntity;
    recipients: NotificationRecipientEntity[];
  }> {
    const uniqueUserIds = Array.from(new Set(input.recipientUserIds));

    return this.dataSource.transaction(async (manager) => {
      const notifRepo = manager.getRepository(NotificationEntity);
      const recRepo = manager.getRepository(NotificationRecipientEntity);

      const notification = await notifRepo.save(
        notifRepo.create({
          type: input.type,
          category: input.category,
          title: input.title,
          body: input.body,
          imageUrl: input.imageUrl ?? null,
          actionUrl: input.actionUrl ?? null,
          isBroadcast: input.isBroadcast,
          createdByUserId: input.createdByUserId ?? null,
          data: input.data ?? {},
        }),
      );

      const recipients: NotificationRecipientEntity[] = [];
      for (const userId of uniqueUserIds) {
        const rec = await recRepo.save(
          recRepo.create({
            notificationId: notification.id,
            userId,
            deliveredAt: null,
            isRead: false,
            readAt: null,
          }),
        );
        recipients.push(rec);
      }

      return { notification, recipients };
    });
  }

  async markRecipientDelivered(
    notificationId: string,
    userId: string,
  ): Promise<void> {
    await this.recipientRepo
      .createQueryBuilder()
      .update(NotificationRecipientEntity)
      .set({ deliveredAt: new Date() })
      .where('notification_id = :notificationId', { notificationId })
      .andWhere('user_id = :userId', { userId })
      .andWhere('delivered_at IS NULL')
      .execute();
  }

  async markRecipientsDeliveredForUser(recipientIds: string[]): Promise<void> {
    if (recipientIds.length === 0) return;
    await this.recipientRepo
      .createQueryBuilder()
      .update(NotificationRecipientEntity)
      .set({ deliveredAt: new Date() })
      .where('id IN (:...ids)', { ids: recipientIds })
      .andWhere('delivered_at IS NULL')
      .execute();
  }

  async paginateInboxForUser(
    userId: string,
    query: ListNotificationsQueryInput,
  ): Promise<PaginatedResult<NotificationRecipientEntity>> {
    const qb = this.recipientRepo
      .createQueryBuilder('rec')
      .innerJoinAndSelect('rec.notification', 'notif')
      .where('rec.userId = :userId', { userId });

    if (query.unreadOnly) {
      qb.andWhere('rec.isRead = :isRead', { isRead: false });
    }

    if (query.category) {
      qb.andWhere('notif.category = :category', { category: query.category });
    }

    if (query.since) {
      qb.andWhere('notif.createdAt >= :since', {
        since: new Date(query.since),
      });
    }

    qb.orderBy('notif.createdAt', 'DESC');
    return paginateQueryBuilder(qb, query);
  }

  async markAsRead(userId: string, notificationId: string): Promise<boolean> {
    const now = new Date();
    const res = await this.recipientRepo
      .createQueryBuilder()
      .update(NotificationRecipientEntity)
      .set({
        isRead: true,
        readAt: now,
        deliveredAt: () => 'COALESCE(delivered_at, CURRENT_TIMESTAMP(6))',
      })
      .where('user_id = :userId', { userId })
      .andWhere('notification_id = :notificationId', { notificationId })
      .execute();
    return (res.affected ?? 0) > 0;
  }

  async markAllAsRead(userId: string): Promise<number> {
    const now = new Date();
    const res = await this.recipientRepo
      .createQueryBuilder()
      .update(NotificationRecipientEntity)
      .set({
        isRead: true,
        readAt: now,
        deliveredAt: () => 'COALESCE(delivered_at, CURRENT_TIMESTAMP(6))',
      })
      .where('user_id = :userId', { userId })
      .andWhere('is_read = :isRead', { isRead: false })
      .execute();
    return res.affected ?? 0;
  }

  async getUnreadCount(userId: string): Promise<number> {
    return this.recipientRepo.count({
      where: { userId, isRead: false },
    });
  }

  async getDeliveryStats(notificationId: string) {
    const rows = await this.recipientRepo.find({
      where: { notificationId },
    });
    const total = rows.length;
    const delivered = rows.filter((r) => r.deliveredAt !== null).length;
    const read = rows.filter((r) => r.isRead).length;
    return { total, delivered, read };
  }
}