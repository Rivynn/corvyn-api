import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { FcmAdapter } from '@infrastructure/adapters/fcm.adapter';
import { RoleEntity } from '@modules/rbac/entities/role.entity';
import { UserEntity } from '@modules/users/entities/user.entity';
import { NotificationsController } from './controllers/notifications.controller';
import { NotificationRecipientEntity } from './entities/notification-recipient.entity';
import { NotificationEntity } from './entities/notification.entity';
import { UserDeviceEntity } from './entities/user-device.entity';
import { NotificationsRepository } from './repositories/notifications.repository';
import { UserDevicesRepository } from './repositories/user-devices.repository';
import { DeviceTokenService } from './services/device-token.service';
import { NotificationAutomationService } from './services/notification-automation.service';
import { NotificationTargetResolver } from './services/notification-target.resolver';
import { NotificationsService } from './services/notifications.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      NotificationEntity,
      NotificationRecipientEntity,
      UserDeviceEntity,
      UserEntity,
      RoleEntity,
    ]),
  ],
  controllers: [NotificationsController],
  providers: [
    FcmAdapter,
    NotificationsRepository,
    UserDevicesRepository,
    NotificationTargetResolver,
    NotificationsService,
    DeviceTokenService,
    NotificationAutomationService,
  ],
  exports: [
    NotificationsService,
    DeviceTokenService,
    NotificationAutomationService,
  ],
})
export class NotificationsModule {}