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
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import * as actorType from '@common/contracts/actor.type';
import * as paginationSchema from '@common/contracts/pagination.schema';
import { CurrentActor } from '@common/decorators/current-actor.decorator';
import { RequirePermissions } from '@common/decorators/require-permissions.decorator';
import { PermissionsGuard } from '@common/guards/permissions.guard';
import { ZodValidationPipe } from '@common/pipes/zod-validation.pipe';
import { SWAGGER_SECURITY, SWAGGER_TAGS } from '@config/swagger.config';
import { PERMISSION_CODES } from '@modules/rbac/types/rbac.types';
import * as updateAvatarSchema from '../dto/update-avatar.schema';
import * as usersSchema from '../dto/users.schema';
import { UsersService } from '../services/users.service';

@ApiTags(SWAGGER_TAGS.USERS)
@ApiBearerAuth(SWAGGER_SECURITY.BEARER_JWT)
@UseGuards(PermissionsGuard)
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @RequirePermissions(PERMISSION_CODES.ACTIVITY_READ)
  @ApiOperation({
    summary: 'Ambil daftar akun pengguna (paginated, khusus staf/admin/owner)',
  })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'sortOrder', required: false, enum: ['asc', 'desc'] })
  @ApiOkResponse({ description: 'Daftar pengguna berhasil diambil' })
  async findAll(
    @Query(new ZodValidationPipe(paginationSchema.PaginationQuerySchema))
    query: paginationSchema.PaginationQueryInput,
  ) {
    return this.usersService.listUsers(query);
  }

  @Patch('me/avatar')
  @ApiOperation({
    summary:
      'Hubungkan file hasil upload (/files/upload) ke avatar_url user aktif',
  })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['fileId'],
      properties: {
        fileId: {
          type: 'string',
          format: 'uuid',
          example: '550e8400-e29b-41d4-a716-446655440000',
        },
      },
    },
  })
  @ApiOkResponse({ description: 'Avatar pengguna aktif berhasil diperbarui' })
  async updateMyAvatar(
    @CurrentActor() actor: actorType.ActiveActor,
    @Body(new ZodValidationPipe(updateAvatarSchema.UpdateAvatarSchema))
    body: updateAvatarSchema.UpdateAvatarInput,
  ) {
    return this.usersService.updateUserAvatar(actor.userId, body.fileId);
  }

  @Get(':id')
  @RequirePermissions(PERMISSION_CODES.ACTIVITY_READ)
  @ApiOperation({ summary: 'Ambil detail pengguna berdasarkan ID' })
  @ApiOkResponse({ description: 'Detail pengguna ditemukan' })
  async findOne(@Param('id') id: string) {
    return this.usersService.getUserById(id);
  }

  @Post()
  @RequirePermissions(
    PERMISSION_CODES.ROLE_MANAGE,
    PERMISSION_CODES.PERMISSION_MANAGE,
  )
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Buat akun pengguna baru dengan role tertentu' })
  @ApiCreatedResponse({ description: 'Pengguna berhasil dibuat' })
  async create(
    @Body(new ZodValidationPipe(usersSchema.CreateUserSchema))
    body: usersSchema.CreateUserInput,
  ) {
    return this.usersService.createUser(body);
  }

  @Patch(':id')
  @RequirePermissions(PERMISSION_CODES.ROLE_MANAGE)
  @ApiOperation({
    summary: 'Perbarui profil, status aktif, role, atau label owner',
  })
  @ApiOkResponse({ description: 'Pengguna berhasil diperbarui' })
  async update(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(usersSchema.UpdateUserSchema))
    body: usersSchema.UpdateUserInput,
  ) {
    return this.usersService.updateUser(id, body);
  }

  @Delete(':id')
  @RequirePermissions(PERMISSION_CODES.ROLE_MANAGE)
  @ApiOperation({ summary: 'Hapus akun pengguna' })
  @ApiOkResponse({ description: 'Pengguna berhasil dihapus' })
  async remove(@Param('id') id: string) {
    return this.usersService.deleteUser(id);
  }
}