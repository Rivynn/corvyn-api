import { Injectable } from '@nestjs/common';
import { Observable, Subject } from 'rxjs';
import { filter, map } from 'rxjs/operators';
import { FcmAdapter } from '@infrastructure/adapters/fcm.adapter';
import { ListNotificationsQueryInput } from '../dto/list-notifications.schema';
import { NotificationsRepository } from '../repositories/notifications.repository';
import { UserDevicesRepository } from '../repositories/user-devices.repository';
import { DispatchNotificationCommand } from '../types/notification.types';
import { NotificationTargetResolver } from './notification-target.resolver';

export interface SseNotificationEvent {
  userId: string;
  event: string;
  payload: Record<string, unknown>;
}

@Injectable()
export class NotificationsService {
  private readonly stream$ = new Subject<SseNotificationEvent>();
  private readonly connectedUsers = new Set<string>();

  constructor(
    private readonly notificationsRepo: NotificationsRepository,
    private readonly devicesRepo: UserDevicesRepository,
    private readonly targetResolver: NotificationTargetResolver,
    private readonly fcmAdapter: FcmAdapter,
  ) {}

  async dispatch(cmd: DispatchNotificationCommand) {
    const recipientUserIds = await this.targetResolver.resolveUserIds(
      cmd.target,
    );

    const { notification, recipients } =
      await this.notificationsRepo.createWithRecipients({
        type: cmd.type,
        category: cmd.category ?? 'general',
        title: cmd.title,
        body: cmd.body,
        imageUrl: cmd.imageUrl ?? null,
        actionUrl: cmd.actionUrl ?? null,
        isBroadcast: Boolean(cmd.target.broadcastAll),
        createdByUserId: cmd.createdByUserId ?? null,
        data: cmd.data ?? {},
        recipientUserIds,
      });

    for (const rec of recipients) {
      if (this.connectedUsers.has(rec.userId)) {
        const deliveredAt = new Date();
        this.stream$.next({
          userId: rec.userId,
          event: 'notification',
          payload: {
            id: notification.id,
            recipientId: rec.id,
            type: notification.type,
            category: notification.category,
            title: notification.title,
            body: notification.body,
            imageUrl: notification.imageUrl ?? null,
            actionUrl: notification.actionUrl ?? null,
            data: notification.data,
            deliveredAt: deliveredAt.toISOString(),
            isRead: false,
            createdAt: notification.createdAt,
          },
        });
        await this.notificationsRepo.markRecipientDelivered(
          notification.id,
          rec.userId,
        );
      }
    }

    const devices = await this.devicesRepo.findActiveTokensByUserIds(
      recipientUserIds,
    );
    const tokens = devices.map((d) => d.fcmToken);

    if (tokens.length > 0) {
      const fcmResult = await this.fcmAdapter.sendMulticast({
        tokens,
        title: notification.title,
        body: notification.body,
        imageUrl: notification.imageUrl ?? null,
        data: {
          ...notification.data,
          notificationId: notification.id,
          type: notification.type,
          category: notification.category,
          actionUrl: notification.actionUrl ?? '',
        },
      });

      if (fcmResult.invalidTokens.length > 0) {
        await this.devicesRepo.deactivateTokens(fcmResult.invalidTokens);
      }

      if (fcmResult.successCount > 0) {
        const usersWithDevices = Array.from(
          new Set(devices.map((d) => d.userId)),
        );
        for (const uid of usersWithDevices) {
          await this.notificationsRepo.markRecipientDelivered(
            notification.id,
            uid,
          );
        }
      }
    }

    return {
      notificationId: notification.id,
      recipientCount: recipients.length,
    };
  }

  subscribeStream(
    userId: string,
  ): Observable<{ data: SseNotificationEvent['payload'] }> {
    this.connectedUsers.add(userId);

    return new Observable<{ data: SseNotificationEvent['payload'] }>(
      (subscriber) => {
        const sub = this.stream$
          .pipe(
            filter((evt) => evt.userId === userId),
            map((evt) => ({ data: evt.payload })),
          )
          .subscribe({
            next: (val) => subscriber.next(val),
            error: (err) => subscriber.error(err),
            complete: () => subscriber.complete(),
          });

        return () => {
          sub.unsubscribe();
          this.connectedUsers.delete(userId);
        };
      },
    );
  }

  async getInbox(userId: string, query: ListNotificationsQueryInput) {
    const pageResult = await this.notificationsRepo.paginateInboxForUser(
      userId,
      query,
    );

    if (query.markDelivered !== false && pageResult.items.length > 0) {
      const undeliveredIds = pageResult.items
        .filter((item) => !item.deliveredAt)
        .map((item) => item.id);
      await this.notificationsRepo.markRecipientsDeliveredForUser(
        undeliveredIds,
      );
    }

    const unreadCount = await this.notificationsRepo.getUnreadCount(userId);
    return {
      ...pageResult,
      unreadCount,
    };
  }

  async markRead(userId: string, notificationId: string) {
    const updated = await this.notificationsRepo.markAsRead(
      userId,
      notificationId,
    );
    const unreadCount = await this.notificationsRepo.getUnreadCount(userId);
    return { updated, notificationId, unreadCount };
  }

  async markAllRead(userId: string) {
    const updatedCount = await this.notificationsRepo.markAllAsRead(userId);
    return { updatedCount, unreadCount: 0 };
  }

  getDeliveryStats(notificationId: string) {
    return this.notificationsRepo.getDeliveryStats(notificationId);
  }
}