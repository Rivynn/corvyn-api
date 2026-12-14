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
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import * as actorType from '@common/contracts/actor.type';
import { CurrentActor } from '@common/decorators/current-actor.decorator';
import { RequirePermissions } from '@common/decorators/require-permissions.decorator';
import { PermissionsGuard } from '@common/guards/permissions.guard';
import { ZodValidationPipe } from '@common/pipes/zod-validation.pipe';
import { SWAGGER_SECURITY, SWAGGER_TAGS } from '@config/swagger.config';
import * as rbacSchema from '../dto/rbac.schema';
import { RolesService } from '../services/roles.service';
import { PERMISSION_CODES } from '../types/rbac.types';

@ApiTags(SWAGGER_TAGS.RBAC)
@ApiBearerAuth(SWAGGER_SECURITY.BEARER_JWT)
@UseGuards(PermissionsGuard)
@Controller('rbac')
export class RolesController {
  constructor(private readonly rolesService: RolesService) {}

  @Get('permissions')
  @RequirePermissions(PERMISSION_CODES.RBAC_READ)
  @ApiOperation({ summary: 'Ambil seluruh daftar permission yang tersedia' })
  @ApiOkResponse({ description: 'Daftar permission berhasil diambil' })
  async listPermissions() {
    return this.rolesService.listPermissions();
  }

  @Get('roles')
  @RequirePermissions(PERMISSION_CODES.RBAC_READ)
  @ApiOperation({
    summary: 'Ambil seluruh role beserta metadata UI & permission',
  })
  @ApiOkResponse({ description: 'Daftar role berhasil diambil' })
  async listRoles() {
    return this.rolesService.listRoles();
  }

  @Get('roles/:id')
  @RequirePermissions(PERMISSION_CODES.RBAC_READ)
  @ApiOperation({ summary: 'Ambil detail role berdasarkan ID' })
  @ApiOkResponse({ description: 'Detail role ditemukan' })
  async getRole(@Param('id') id: string) {
    return this.rolesService.getRoleById(id);
  }

  @Post('roles')
  @RequirePermissions(PERMISSION_CODES.ROLE_MANAGE)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary:
      'Buat role dinamis baru beserta icon, warna, panelKey, defaultRoute & permission',
  })
  @ApiCreatedResponse({ description: 'Role baru berhasil dibuat' })
  async createRole(
    @CurrentActor() actor: actorType.ActiveActor,
    @Body(new ZodValidationPipe(rbacSchema.CreateRoleSchema))
    body: rbacSchema.CreateRoleInput,
  ) {
    return this.rolesService.createRole(actor, body);
  }

  @Patch('roles/:id')
  @RequirePermissions(
    PERMISSION_CODES.ROLE_MANAGE,
    PERMISSION_CODES.PERMISSION_MANAGE,
  )
  @ApiOperation({ summary: 'Perbarui konfigurasi role dinamis & permission' })
  @ApiOkResponse({ description: 'Role berhasil diperbarui' })
  async updateRole(
    @CurrentActor() actor: actorType.ActiveActor,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(rbacSchema.UpdateRoleSchema))
    body: rbacSchema.UpdateRoleInput,
  ) {
    return this.rolesService.updateRole(actor, id, body);
  }

  @Delete('roles/:id')
  @RequirePermissions(PERMISSION_CODES.ROLE_MANAGE)
  @ApiOperation({ summary: 'Hapus role non-sistem' })
  @ApiOkResponse({ description: 'Role berhasil dihapus' })
  async deleteRole(
    @CurrentActor() actor: actorType.ActiveActor,
    @Param('id') id: string,
  ) {
    return this.rolesService.deleteRole(actor, id);
  }
}