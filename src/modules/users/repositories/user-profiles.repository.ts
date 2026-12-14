import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BaseTypeormRepository } from '@infrastructure/database/base.repository';
import { UserProfileEntity } from '../entities/user-profile.entity';

@Injectable()
export class UserProfilesRepository extends BaseTypeormRepository<UserProfileEntity> {
  constructor(
    @InjectRepository(UserProfileEntity)
    repo: Repository<UserProfileEntity>,
  ) {
    super(repo, 'UserProfile');
  }

  async findByUserId(userId: string): Promise<UserProfileEntity | null> {
    return this.repository.findOne({
      where: { userId },
      relations: {
        user: {
          role: true,
        },
      },
    });
  }

  async findPublicProfiles(): Promise<UserProfileEntity[]> {
    return this.repository
      .createQueryBuilder('profile')
      .innerJoinAndSelect('profile.user', 'user')
      .leftJoinAndSelect('user.role', 'role')
      .where('user.isActive = :isActive', { isActive: true })
      .orderBy('profile.createdAt', 'ASC')
      .getMany();
  }
}
