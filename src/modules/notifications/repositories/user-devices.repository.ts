import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { BaseTypeormRepository } from '@infrastructure/database/base.repository';
import { UserDeviceEntity } from '../entities/user-device.entity';

@Injectable()
export class UserDevicesRepository extends BaseTypeormRepository<UserDeviceEntity> {
  constructor(
    @InjectRepository(UserDeviceEntity)
    repo: Repository<UserDeviceEntity>,
  ) {
    super(repo, 'UserDevice');
  }

  async findByToken(fcmToken: string): Promise<UserDeviceEntity | null> {
    return this.repository.findOne({
      where: { fcmToken },
    });
  }

  async findByUserAndToken(
    userId: string,
    fcmToken: string,
  ): Promise<UserDeviceEntity | null> {
    return this.repository.findOne({
      where: { userId, fcmToken },
    });
  }

  async findActiveTokensByUserIds(
    userIds: string[],
  ): Promise<UserDeviceEntity[]> {
    if (userIds.length === 0) return [];
    return this.repository.find({
      where: {
        userId: In(userIds),
        isActive: true,
      },
    });
  }

  async deactivateTokens(tokens: string[]): Promise<void> {
    if (tokens.length === 0) return;
    await this.repository.update(
      { fcmToken: In(tokens) },
      { isActive: false },
    );
  }
}