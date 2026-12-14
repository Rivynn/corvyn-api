import { Column, Entity, Index, OneToMany } from 'typeorm';
import { BaseEntity } from '@infrastructure/database/base.entity';
import type { NotificationRecipientEntity } from './notification-recipient.entity';

@Entity('notifications')
@Index('idx_notifications_type', ['type'])
@Index('idx_notifications_category', ['category'])
export class NotificationEntity extends BaseEntity {
  @Column({ name: 'type', type: 'varchar', length: 80 })
  type!: string;

  @Column({
    name: 'category',
    type: 'varchar',
    length: 64,
    default: 'general',
  })
  category!: string;

  @Column({ name: 'title', type: 'varchar', length: 160 })
  title!: string;

  @Column({ name: 'body', type: 'text' })
  body!: string;

  @Column({ name: 'image_url', type: 'varchar', length: 500, nullable: true })
  imageUrl?: string | null;

  @Column({ name: 'action_url', type: 'varchar', length: 500, nullable: true })
  actionUrl?: string | null;

  @Column({ name: 'is_broadcast', type: 'boolean', default: false })
  isBroadcast!: boolean;

  @Column({
    name: 'created_by_user_id',
    type: 'varchar',
    length: 36,
    nullable: true,
  })
  createdByUserId?: string | null;

  @Column({ name: 'data', type: 'json' })
  data!: Record<string, string>;

  @OneToMany('NotificationRecipientEntity', 'notification')
  recipients?: NotificationRecipientEntity[];
}