export interface NotificationTargetSpec {
  /** Daftar userId spesifik (misal: beberapa anggota tim, penerima chat, atau user pemesan) */
  userIds?: string[];
  /** Semua user aktif dengan role code tertentu (misal: ['admin', 'team_member']) */
  roleCodes?: string[];
  /** Semua user aktif yang punya permission/fitur tertentu */
  permissionCodes?: string[];
  /** Broadcast ke seluruh user aktif */
  broadcastAll?: boolean;
  /** Pengecualian userId tertentu (misal: pengirim chat/event) */
  excludeUserIds?: string[];
}

export interface DispatchNotificationCommand {
  type: string;
  category?: string;
  title: string;
  body: string;
  imageUrl?: string | null;
  actionUrl?: string | null;
  data?: Record<string, string>;
  createdByUserId?: string | null;
  target: NotificationTargetSpec;
}