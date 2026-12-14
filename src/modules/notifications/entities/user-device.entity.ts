import { Column, Entity, Index } from 'typeorm';
import { BaseEntity } from '@infrastructure/database/base.entity';

@Entity('user_devices')
@Index('uq_user_device_token', ['fcmToken'], { unique: true })
@Index('idx_user_devices_user_active', ['userId', 'isActive'])
export class UserDeviceEntity extends BaseEntity {
  @Column({ name: 'user_id', type: 'varchar', length: 36 })
  userId!: string;

  @Column({ name: 'fcm_token', type: 'varchar', length: 255 })
  fcmToken!: string;

  @Column({ name: 'platform', type: 'varchar', length: 32, default: 'android' })
  platform!: string;

  @Column({ name: 'device_name', type: 'varchar', length: 120, nullable: true })
  deviceName?: string | null;

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive!: boolean;
}