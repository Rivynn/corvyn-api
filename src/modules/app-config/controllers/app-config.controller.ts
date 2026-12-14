import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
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
import * as appConfigSchema from '../dto/app-config.schema';
import { AppConfigService } from '../services/app-config.service';

@ApiTags('App Config')
@UseGuards(PermissionsGuard)
@Controller('app-config')
export class AppConfigController {
  constructor(private readonly appConfigService: AppConfigService) {}

  @Get('public')
  @Public()
  @ApiOperation({
    summary:
      'Ambil konfigurasi publik aplikasi (nama, logo, kontak, dan status maintenance)',
  })
  async getPublic() {
    return this.appConfigService.getPublicConfig();
  }

  @Get()
  @RequirePermissions(PERMISSION_CODES.APP_CONFIG_READ)
  @ApiBearerAuth(SWAGGER_SECURITY.BEARER_JWT)
  @ApiOperation({
    summary: 'Ambil konfigurasi lengkap aplikasi & maintenance (read-only untuk admin)',
  })
  async getFull() {
    return this.appConfigService.getAdminConfig();
  }

  @Patch()
  @RequirePermissions(PERMISSION_CODES.APP_CONFIG_MANAGE)
  @ApiBearerAuth(SWAGGER_SECURITY.BEARER_JWT)
  @ApiOperation({
    summary:
      'Perbarui konfigurasi aplikasi atau mode maintenance (tidak boleh kosong, khusus owner)',
  })
  async update(
    @Body(new ZodValidationPipe(appConfigSchema.UpdateAppConfigSchema))
    body: appConfigSchema.UpdateAppConfigInput,
  ) {
    return this.appConfigService.updateConfig(body);
  }

  @Post('reset-default')
  @RequirePermissions(PERMISSION_CODES.APP_CONFIG_MANAGE)
  @ApiBearerAuth(SWAGGER_SECURITY.BEARER_JWT)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Kembalikan konfigurasi aplikasi ke nilai default (khusus owner)',
  })
  async resetDefault() {
    return this.appConfigService.resetToDefault();
  }

  @Delete()
  @RequirePermissions(PERMISSION_CODES.APP_CONFIG_MANAGE)
  @ApiBearerAuth(SWAGGER_SECURITY.BEARER_JWT)
  @ApiOperation({ summary: 'Konfigurasi utama tidak dapat dihapus' })
  async remove() {
    return this.appConfigService.preventDeleteConfig();
  }
}