import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '@common/decorators/public.decorator';
import { ZodValidationPipe } from '@common/pipes/zod-validation.pipe';
import { SWAGGER_TAGS } from '@config/swagger.config';
import * as portfolioSchema from '../dto/portfolio.schema';
import { PortfolioService } from '../services/portfolio.service';
import { UserProfileService } from '../services/user-profile.service';

@ApiTags(SWAGGER_TAGS.CATALOG)
@Public()
@Controller('public/portfolio')
export class PublicPortfolioController {
  constructor(
    private readonly profileService: UserProfileService,
    private readonly portfolioService: PortfolioService,
  ) {}

  @Get('profiles')
  @ApiOperation({
    summary: 'Ambil daftar profil publik tim/owner untuk landing page',
  })
  @ApiOkResponse({ description: 'Daftar profil publik berhasil diambil' })
  async getProfiles() {
    return this.profileService.getPublicProfiles();
  }

  @Get('profiles/:userId')
  @ApiOperation({
    summary: 'Ambil detail profil publik user untuk landing page',
  })
  @ApiOkResponse({ description: 'Detail profil publik ditemukan' })
  async getProfile(@Param('userId') userId: string) {
    return this.profileService.getPublicProfileByUserId(userId);
  }

  @Get('projects')
  @ApiOperation({
    summary:
      'Ambil daftar project portofolio yang dipublikasikan (bisa filter tim, featured, atau userId)',
  })
  @ApiOkResponse({ description: 'Daftar project publik berhasil diambil' })
  async getProjects(
    @Query(new ZodValidationPipe(portfolioSchema.ListPortfolioQuerySchema))
    query: portfolioSchema.ListPortfolioQueryInput,
  ) {
    return this.portfolioService.listPublicProjects(query);
  }

  @Get('projects/:slug')
  @ApiOperation({
    summary:
      'Ambil detail project portofolio publik berdasarkan slug (beserta media foto/video & tim)',
  })
  @ApiOkResponse({ description: 'Detail project publik ditemukan' })
  async getProjectBySlug(@Param('slug') slug: string) {
    return this.portfolioService.getPublicProjectBySlug(slug);
  }
}
