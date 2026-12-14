import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
} from 'typeorm';
import { BaseEntity } from '@infrastructure/database/base.entity';
import type { NotificationEntity } from './notification.entity';

@Entity('notification_recipients')
@Index('uq_notif_recipient', ['notificationId', 'userId'], { unique: true })
@Index('idx_notif_recipient_user_read', ['userId', 'isRead', 'createdAt'])
@Index('idx_notif_recipient_user_delivered', ['userId', 'deliveredAt'])
export class NotificationRecipientEntity extends BaseEntity {
  @Column({ name: 'notification_id', type: 'varchar', length: 36 })
  notificationId!: string;

  @ManyToOne('NotificationEntity', 'recipients', { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'notification_id' })
  notification?: NotificationEntity;

  @Column({ name: 'user_id', type: 'varchar', length: 36 })
  userId!: string;

  @Column({ name: 'delivered_at', type: 'datetime', nullable: true })
  deliveredAt?: Date | null;

  @Column({ name: 'is_read', type: 'boolean', default: false })
  isRead!: boolean;

  @Column({ name: 'read_at', type: 'datetime', nullable: true })
  readAt?: Date | null;
}