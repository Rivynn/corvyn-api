import { Column, Entity, Index } from 'typeorm';
import { BaseEntity } from '@infrastructure/database/base.entity';

@Entity('app_configs')
@Index('uq_app_configs_key', ['configKey'], { unique: true })
export class AppConfigEntity extends BaseEntity {
  @Column({ name: 'config_key', type: 'varchar', length: 64, default: 'primary' })
  configKey!: string;

  @Column({ name: 'app_name', type: 'varchar', length: 120 })
  appName!: string;

  @Column({ name: 'app_short_name', type: 'varchar', length: 40 })
  appShortName!: string;

  @Column({ name: 'tagline', type: 'varchar', length: 240 })
  tagline!: string;

  @Column({ name: 'logo_url', type: 'varchar', length: 500 })
  logoUrl!: string;

  @Column({ name: 'logo_dark_url', type: 'varchar', length: 500 })
  logoDarkUrl!: string;

  @Column({ name: 'favicon_url', type: 'varchar', length: 500 })
  faviconUrl!: string;

  @Column({ name: 'support_email', type: 'varchar', length: 160 })
  supportEmail!: string;

  @Column({ name: 'support_phone', type: 'varchar', length: 40 })
  supportPhone!: string;

  @Column({ name: 'default_locale', type: 'varchar', length: 16, default: 'id' })
  defaultLocale!: string;

  @Column({ name: 'default_timezone', type: 'varchar', length: 64, default: 'Asia/Makassar' })
  defaultTimezone!: string;

  // --- Maintenance Config Terpisah ---
  @Column({ name: 'maintenance_mode', type: 'boolean', default: false })
  maintenanceMode!: boolean;

  @Column({ name: 'maintenance_title', type: 'varchar', length: 160 })
  maintenanceTitle!: string;

  @Column({ name: 'maintenance_message', type: 'text' })
  maintenanceMessage!: string;

  @Column({
    name: 'maintenance_estimated_end_at',
    type: 'datetime',
    nullable: true,
  })
  maintenanceEstimatedEndAt?: Date | null;

  @Column({ name: 'maintenance_allow_bypass', type: 'boolean', default: true })
  maintenanceAllowBypass!: boolean;

  @Column({ name: 'is_locked_default', type: 'boolean', default: true })
  isLockedDefault!: boolean;
}