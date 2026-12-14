import { Body, Controller, Get, Param, Patch, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import * as actorType from '@common/contracts/actor.type';
import { CurrentActor } from '@common/decorators/current-actor.decorator';
import { ProfileAccessGuard } from '@common/guards/profile-access.guard';
import { ZodValidationPipe } from '@common/pipes/zod-validation.pipe';
import { SWAGGER_SECURITY, SWAGGER_TAGS } from '@config/swagger.config';
import * as userProfileSchema from '../dto/user-profile.schema';
import { UserProfileService } from '../services/user-profile.service';

@ApiTags(SWAGGER_TAGS.USERS)
@ApiBearerAuth(SWAGGER_SECURITY.BEARER_JWT)
@Controller('users')
export class UserProfileController {
  constructor(private readonly profileService: UserProfileService) {}

  @Get('me/profile')
  @ApiOperation({ summary: 'Ambil data diri (profile) user yang sedang login' })
  @ApiOkResponse({ description: 'Profil user aktif berhasil diambil' })
  async getMyProfile(@CurrentActor() actor: actorType.ActiveActor) {
    return this.profileService.getProfileByUserId(actor.userId);
  }

  @Patch('me/profile')
  @ApiOperation({
    summary: 'Perbarui data diri (TTL, kontak, bio, skill, sosmed) user aktif',
  })
  @ApiOkResponse({ description: 'Profil user aktif berhasil diperbarui' })
  async updateMyProfile(
    @CurrentActor() actor: actorType.ActiveActor,
    @Body(new ZodValidationPipe(userProfileSchema.UpdateUserProfileSchema))
    body: userProfileSchema.UpdateUserProfileInput,
  ) {
    return this.profileService.updateProfileByUserId(actor.userId, body);
  }

  @Get(':userId/profile')
  @UseGuards(ProfileAccessGuard)
  @ApiOperation({
    summary:
      'Ambil data diri user berdasarkan userId (hanya pemilik akun, admin, atau owner)',
  })
  @ApiOkResponse({ description: 'Profil user berhasil diambil' })
  async getByUserId(@Param('userId') userId: string) {
    return this.profileService.getProfileByUserId(userId);
  }

  @Patch(':userId/profile')
  @UseGuards(ProfileAccessGuard)
  @ApiOperation({
    summary:
      'Perbarui data diri user berdasarkan userId (hanya pemilik akun, admin, atau owner)',
  })
  @ApiOkResponse({ description: 'Profil user berhasil diperbarui' })
  async updateByUserId(
    @Param('userId') userId: string,
    @Body(new ZodValidationPipe(userProfileSchema.UpdateUserProfileSchema))
    body: userProfileSchema.UpdateUserProfileInput,
  ) {
    return this.profileService.updateProfileByUserId(userId, body);
  }
}