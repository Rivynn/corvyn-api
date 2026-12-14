import * as crypto from 'node:crypto';
import { EntityManager } from 'typeorm';
import { NotificationRecipientEntity } from '@modules/notifications/entities/notification-recipient.entity';
import { NotificationEntity } from '@modules/notifications/entities/notification.entity';
import { UserDeviceEntity } from '@modules/notifications/entities/user-device.entity';
import { UserEntity } from '@modules/users/entities/user.entity';

const NOTIF_TEMPLATES: Array<{
  type: string;
  category: string;
  titlePrefix: string;
  bodyPrefix: string;
  isBroadcast: boolean;
}> = [
  {
    type: 'order.status_updated',
    category: 'orders',
    titlePrefix: 'Update Status Pesanan',
    bodyPrefix: 'Status pesanan klien mengalami pembaruan pada workflow.',
    isBroadcast: false,
  },
  {
    type: 'task.assigned',
    category: 'tasks',
    titlePrefix: 'Tugas Baru Ditugaskan',
    bodyPrefix: 'Item tugas baru telah masuk ke antrean tim.',
    isBroadcast: false,
  },
  {
    type: 'system.announcement',
    category: 'system',
    titlePrefix: 'Informasi Sistem',
    bodyPrefix: 'Pembaruan konfigurasi & jadwal pemeliharaan berkala.',
    isBroadcast: true,
  },
  {
    type: 'rbac.permission_synced',
    category: 'security',
    titlePrefix: 'Sinkronisasi Hak Akses',
    bodyPrefix: 'Daftar permission & menu peran telah diperbarui.',
    isBroadcast: false,
  },
];

const PLATFORMS = ['android', 'ios', 'web'] as const;
const DEVICE_NAMES = [
  'Pixel 8 Pro',
  'Samsung Galaxy S24',
  'iPhone 15',
  'Chrome Desktop',
  'Redmi Note 13',
];

export async function seedDummyNotificationsAndDevices(
  manager: EntityManager,
  users: UserEntity[],
  options?: {
    notificationCount?: number;
    devicesPerUser?: number;
  },
): Promise<{
  notifications: NotificationEntity[];
  recipients: NotificationRecipientEntity[];
  devices: UserDeviceEntity[];
}> {
  if (users.length === 0) {
    return { notifications: [], recipients: [], devices: [] };
  }

  const notificationCount = options?.notificationCount ?? 30;
  const devicesPerUser = options?.devicesPerUser ?? 2;

  const notifRepo = manager.getRepository(NotificationEntity);
  const recipientRepo = manager.getRepository(NotificationRecipientEntity);
  const deviceRepo = manager.getRepository(UserDeviceEntity);

  const creator = users[0];
  const notificationsToCreate: NotificationEntity[] = [];

  for (let i = 0; i < notificationCount; i++) {
    const tpl = NOTIF_TEMPLATES[i % NOTIF_TEMPLATES.length];
    const targetUser = users[i % users.length];

    notificationsToCreate.push(
      notifRepo.create({
        type: tpl.type,
        category: tpl.category,
        title: `${tpl.titlePrefix} #${i + 1}`,
        body: `${tpl.bodyPrefix} (Dummy #${i + 1})`,
        imageUrl: null,
        actionUrl: `/dashboard/${tpl.category}`,
        isBroadcast: tpl.isBroadcast,
        createdByUserId: creator.id,
        data: {
          seedIndex: String(i + 1),
          targetUserId: targetUser.id,
          category: tpl.category,
        },
      }),
    );
  }

  const savedNotifications: NotificationEntity[] = [];
  for (let i = 0; i < notificationsToCreate.length; i += 50) {
    const batch = notificationsToCreate.slice(i, i + 50);
    savedNotifications.push(...(await notifRepo.save(batch)));
  }

  // Buat penerima notifikasi unik berdasarkan (notificationId, userId)
  const recipientsToCreate: NotificationRecipientEntity[] = [];
  const seenPairs = new Set<string>();

  for (let i = 0; i < savedNotifications.length; i++) {
    const notif = savedNotifications[i];
    const targetUsers = notif.isBroadcast ? users : [users[i % users.length]];

    for (let uIdx = 0; uIdx < targetUsers.length; uIdx++) {
      const u = targetUsers[uIdx];
      const pairKey = `${notif.id}:${u.id}`;
      if (seenPairs.has(pairKey)) continue;
      seenPairs.add(pairKey);

      const isRead = (i + uIdx) % 3 === 0;
      const now = new Date();
      recipientsToCreate.push(
        recipientRepo.create({
          notificationId: notif.id,
          userId: u.id,
          deliveredAt: now,
          isRead,
          readAt: isRead ? now : null,
        }),
      );
    }
  }

  const savedRecipients: NotificationRecipientEntity[] = [];
  for (let i = 0; i < recipientsToCreate.length; i += 100) {
    const batch = recipientsToCreate.slice(i, i + 100);
    savedRecipients.push(...(await recipientRepo.save(batch)));
  }

  // Buat device token unik untuk masing-masing user
  const devicesToCreate: UserDeviceEntity[] = [];
  for (let uIdx = 0; uIdx < users.length; uIdx++) {
    const user = users[uIdx];
    for (let dIdx = 0; dIdx < devicesPerUser; dIdx++) {
      const seq = uIdx * devicesPerUser + dIdx + 1;
      const platform = PLATFORMS[(uIdx + dIdx) % PLATFORMS.length];
      const deviceName = DEVICE_NAMES[(uIdx + dIdx) % DEVICE_NAMES.length];
      const tokenHash = crypto
        .createHash('sha256')
        .update(`dummy-fcm-${user.id}-${dIdx}-${seq}`)
        .digest('hex')
        .slice(0, 48);

      devicesToCreate.push(
        deviceRepo.create({
          userId: user.id,
          fcmToken: `fcm_dummy_${seq}_${tokenHash}`,
          platform,
          deviceName: `${deviceName} #${dIdx + 1}`,
          isActive: dIdx === 0 ? true : seq % 4 !== 0,
        }),
      );
    }
  }

  const savedDevices: UserDeviceEntity[] = [];
  for (let i = 0; i < devicesToCreate.length; i += 100) {
    const batch = devicesToCreate.slice(i, i + 100);
    savedDevices.push(...(await deviceRepo.save(batch)));
  }

  return {
    notifications: savedNotifications,
    recipients: savedRecipients,
    devices: savedDevices,
  };
}
