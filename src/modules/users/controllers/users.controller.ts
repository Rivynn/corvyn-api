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
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import * as paginationSchema from '@common/contracts/pagination.schema';
import { ZodValidationPipe } from '@common/pipes/zod-validation.pipe';
import { SWAGGER_SECURITY, SWAGGER_TAGS } from '@config/swagger.config';
import * as usersSchema from '../dto/users.schema';
import { UsersService } from '../services/users.service';

@ApiTags(SWAGGER_TAGS.USERS)
@ApiBearerAuth(SWAGGER_SECURITY.BEARER_JWT)
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @ApiOperation({ summary: 'Ambil daftar akun pengguna (paginated)' })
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

  @Get(':id')
  @ApiOperation({ summary: 'Ambil detail pengguna berdasarkan ID' })
  @ApiOkResponse({ description: 'Detail pengguna ditemukan' })
  async findOne(@Param('id') id: string) {
    return this.usersService.getUserById(id);
  }

  @Post()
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
  @ApiOperation({ summary: 'Hapus akun pengguna' })
  @ApiOkResponse({ description: 'Pengguna berhasil dihapus' })
  async remove(@Param('id') id: string) {
    return this.usersService.deleteUser(id);
  }
}
