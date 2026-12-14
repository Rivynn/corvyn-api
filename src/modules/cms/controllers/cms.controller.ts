import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '@common/decorators/public.decorator';
import { RequirePermissions } from '@common/decorators/require-permissions.decorator';
import { PermissionsGuard } from '@common/guards/permissions.guard';
import { ZodValidationPipe } from '@common/pipes/zod-validation.pipe';
import { SWAGGER_SECURITY } from '@config/swagger.config';
import { PERMISSION_CODES } from '@modules/rbac/types/rbac.types';
import * as cmsSchema from '../dto/cms.schema';
import { CmsService } from '../services/cms.service';

@ApiTags('CMS')
@UseGuards(PermissionsGuard)
@Controller('cms')
export class CmsController {
  constructor(private readonly cmsService: CmsService) {}

  @Get('public/sections')
  @Public()
  @ApiOperation({
    summary:
      'Ambil semua section landing page promosi untuk pengguna (selalu ada default)',
  })
  async listPublic() {
    return this.cmsService.getPublicLandingSections();
  }

  @Get('public/sections/:slug')
  @Public()
  @ApiOperation({ summary: 'Ambil detail section landing page berdasarkan slug' })
  async getPublicBySlug(@Param('slug') slug: string) {
    return this.cmsService.getPublicSectionBySlug(slug);
  }

  @Get('sections')
  @RequirePermissions(PERMISSION_CODES.CMS_MANAGE)
  @ApiBearerAuth(SWAGGER_SECURITY.BEARER_JWT)
  @ApiOperation({ summary: 'Ambil seluruh section CMS termasuk draft' })
  async listAdmin() {
    return this.cmsService.listAllSections();
  }

  @Post('sections')
  @RequirePermissions(PERMISSION_CODES.CMS_MANAGE)
  @ApiBearerAuth(SWAGGER_SECURITY.BEARER_JWT)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Tambah atau upsert section CMS landing page' })
  async upsert(
    @Body(new ZodValidationPipe(cmsSchema.UpsertCmsSectionSchema))
    body: cmsSchema.UpsertCmsSectionInput,
  ) {
    return this.cmsService.createOrUpsertSection(body);
  }

  @Patch('sections/:slug')
  @RequirePermissions(PERMISSION_CODES.CMS_MANAGE)
  @ApiBearerAuth(SWAGGER_SECURITY.BEARER_JWT)
  @ApiOperation({ summary: 'Perbarui konten section CMS (tidak boleh kosong)' })
  async update(
    @Param('slug') slug: string,
    @Body(new ZodValidationPipe(cmsSchema.UpdateCmsSectionSchema))
    body: cmsSchema.UpdateCmsSectionInput,
  ) {
    return this.cmsService.updateSection(slug, body);
  }

  @Post('sections/:slug/reset-default')
  @RequirePermissions(PERMISSION_CODES.CMS_MANAGE)
  @ApiBearerAuth(SWAGGER_SECURITY.BEARER_JWT)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Kembalikan section default ke teks promosi awal' })
  async resetDefault(@Param('slug') slug: string) {
    return this.cmsService.resetSectionToDefault(slug);
  }

  @Delete('sections/:slug')
  @RequirePermissions(PERMISSION_CODES.CMS_MANAGE)
  @ApiBearerAuth(SWAGGER_SECURITY.BEARER_JWT)
  @ApiOperation({
    summary: 'Hapus section CMS tambahan (section default tidak bisa dihapus)',
  })
  async remove(@Param('slug') slug: string) {
    return this.cmsService.deleteSection(slug);
  }
}