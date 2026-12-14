import { Injectable } from '@nestjs/common';
import { DomainException } from '@common/errors/domain.exception';
import { UpdateUserProfileInput } from '../dto/user-profile.schema';
import { UserProfileEntity } from '../entities/user-profile.entity';
import { UserProfilesRepository } from '../repositories/user-profiles.repository';
import { UsersRepository } from '../repositories/users.repository';

@Injectable()
export class UserProfileService {
  constructor(
    private readonly profilesRepo: UserProfilesRepository,
    private readonly usersRepo: UsersRepository,
  ) {}

  async ensureProfile(
    userId: string,
    defaults?: { displayName?: string | null },
  ): Promise<UserProfileEntity> {
    const existing = await this.profilesRepo.findByUserId(userId);
    if (existing) {
      return existing;
    }

    await this.usersRepo.findByIdOrThrow(userId);

    return this.profilesRepo.createAndSave({
      userId,
      displayName: defaults?.displayName ?? null,
      birthPlace: null,
      birthDate: null,
      gender: null,
      phoneNumber: null,
      city: null,
      headline: null,
      bio: null,
      departmentFocus: null,
      skills: [],
      socialLinks: {},
      timezone: 'Asia/Makassar',
      locale: 'id',
    });
  }

  async getProfileByUserId(userId: string): Promise<UserProfileEntity> {
    return this.ensureProfile(userId);
  }

  async updateProfileByUserId(
    userId: string,
    input: UpdateUserProfileInput,
  ): Promise<UserProfileEntity> {
    const profile = await this.ensureProfile(userId);

    if (input.displayName !== undefined) {
      profile.displayName = input.displayName;
    }
    if (input.birthPlace !== undefined) {
      profile.birthPlace = input.birthPlace;
    }
    if (input.birthDate !== undefined) {
      profile.birthDate = input.birthDate;
    }
    if (input.gender !== undefined) {
      profile.gender = input.gender;
    }
    if (input.phoneNumber !== undefined) {
      profile.phoneNumber = input.phoneNumber;
    }
    if (input.city !== undefined) {
      profile.city = input.city;
    }
    if (input.headline !== undefined) {
      profile.headline = input.headline;
    }
    if (input.bio !== undefined) {
      profile.bio = input.bio;
    }
    if (input.departmentFocus !== undefined) {
      profile.departmentFocus = input.departmentFocus;
    }
    if (input.skills !== undefined) {
      profile.skills = input.skills;
    }
    if (input.socialLinks !== undefined) {
      profile.socialLinks = {
        ...profile.socialLinks,
        ...this.cleanSocialLinks(input.socialLinks),
      };
    }
    if (input.timezone !== undefined) {
      profile.timezone = input.timezone;
    }
    if (input.locale !== undefined) {
      profile.locale = input.locale;
    }

    return this.profilesRepo.createAndSave(profile);
  }

  async getPublicProfiles(): Promise<UserProfileEntity[]> {
    return this.profilesRepo.findPublicProfiles();
  }

  async getPublicProfileByUserId(userId: string): Promise<UserProfileEntity> {
    const profile = await this.profilesRepo.findByUserId(userId);
    if (!profile || !profile.user?.isActive) {
      throw DomainException.notFound('UserProfile', userId);
    }
    return profile;
  }

  private cleanSocialLinks(links: Record<string, string | undefined>) {
    const result: Record<string, string> = {};
    for (const [key, value] of Object.entries(links)) {
      const trimmed = value?.trim();
      if (trimmed) {
        result[key] = trimmed;
      }
    }
    return result;
  }
}
