import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { NotificationsService } from './notifications.service';

@Injectable()
export class NotificationAutomationService {
  private readonly logger = new Logger(NotificationAutomationService.name);

  constructor(private readonly notificationsService: NotificationsService) {}

  async notifyUserLogin(params: {
    userId: string;
    deviceName?: string | null;
    ipAddress?: string | null;
    method: 'manual' | 'google';
  }): Promise<void> {
    const deviceLabel = params.deviceName || 'Perangkat baru';
    const ipLabel = params.ipAddress ? ` (${params.ipAddress})` : '';

    await this.notificationsService.dispatch({
      type: 'auth.login_alert',
      category: 'security',
      title: 'Login Baru Terdeteksi',
      body: `Akun kamu baru saja login via ${params.method} dari ${deviceLabel}${ipLabel}.`,
      actionUrl: '/auth/sessions',
      data: {
        method: params.method,
        deviceName: deviceLabel,
        ipAddress: params.ipAddress ?? '',
      },
      target: {
        userIds: [params.userId],
      },
    });
  }

  @Cron(CronExpression.EVERY_DAY_AT_8AM)
  async runDailyDigestSchedule(): Promise<void> {
    if (process.env.NOTIFICATION_SCHEDULE_ENABLED !== 'true') {
      return;
    }

    this.logger.log('Running scheduled daily digest notification...');
    await this.notificationsService.dispatch({
      type: 'schedule.daily_reminder',
      category: 'schedule',
      title: 'Pengingat Harian Corvyn',
      body: 'Jangan lupa cek agenda, tugas tim, dan pembaruan workspace hari ini.',
      actionUrl: '/dashboard',
      target: {
        roleCodes: ['owner', 'admin', 'team_member'],
      },
    });
  }
}