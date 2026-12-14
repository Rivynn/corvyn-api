import { Injectable } from '@nestjs/common';
import { RegisterDeviceInput } from '../dto/register-device.schema';
import { UserDevicesRepository } from '../repositories/user-devices.repository';

@Injectable()
export class DeviceTokenService {
  constructor(private readonly devicesRepo: UserDevicesRepository) {}

  async registerDevice(userId: string, input: RegisterDeviceInput) {
    const existing = await this.devicesRepo.findByToken(input.fcmToken);

    if (existing) {
      existing.userId = userId;
      existing.platform = input.platform;
      existing.deviceName = input.deviceName ?? existing.deviceName ?? null;
      existing.isActive = true;
      return this.devicesRepo.createAndSave(existing);
    }

    return this.devicesRepo.createAndSave({
      userId,
      fcmToken: input.fcmToken,
      platform: input.platform,
      deviceName: input.deviceName ?? null,
      isActive: true,
    });
  }

  async deactivateDevice(userId: string, fcmToken: string) {
    const existing = await this.devicesRepo.findByUserAndToken(
      userId,
      fcmToken,
    );
    if (existing) {
      existing.isActive = false;
      await this.devicesRepo.createAndSave(existing);
    }
    return { deactivated: true };
  }
}