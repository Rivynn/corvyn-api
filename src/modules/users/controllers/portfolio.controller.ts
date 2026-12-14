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
  Put,
  Query,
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
import { PERMISSION_CODES } from '@modules/rbac/types/rbac.types';
import * as portfolioSchema from '../dto/portfolio.schema';
import { PortfolioService } from '../services/portfolio.service';

@ApiTags(SWAGGER_TAGS.USERS)
@ApiBearerAuth(SWAGGER_SECURITY.BEARER_JWT)
@UseGuards(PermissionsGuard)
@Controller('portfolio/projects')
export class PortfolioController {
  constructor(private readonly portfolioService: PortfolioService) {}

  @Get()
  @RequirePermissions(
    PERMISSION_CODES.CMS_MANAGE,
    PERMISSION_CODES.PANEL_MAIN_MANAGE,
  )
  @ApiOperation({
    summary:
      'Ambil seluruh project portofolio (termasuk draft & kolaborasi tim)',
  })
  @ApiOkResponse({ description: 'Daftar project berhasil diambil' })
  async findAll(
    @Query(new ZodValidationPipe(portfolioSchema.ListPortfolioQuerySchema))
    query: portfolioSchema.ListPortfolioQueryInput,
  ) {
    return this.portfolioService.listAllProjects(query);
  }

  @Get(':id')
  @RequirePermissions(
    PERMISSION_CODES.CMS_MANAGE,
    PERMISSION_CODES.PANEL_MAIN_MANAGE,
  )
  @ApiOperation({ summary: 'Ambil detail project portofolio berdasarkan ID' })
  @ApiOkResponse({ description: 'Detail project ditemukan' })
  async findOne(@Param('id') id: string) {
    return this.portfolioService.getProjectById(id);
  }

  @Post()
  @RequirePermissions(PERMISSION_CODES.CMS_MANAGE)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary:
      'Buat project portofolio baru (individu atau tim, lengkap dengan foto/video & GitHub)',
  })
  @ApiCreatedResponse({ description: 'Project portofolio berhasil dibuat' })
  async create(
    @CurrentActor() actor: actorType.ActiveActor,
    @Body(new ZodValidationPipe(portfolioSchema.CreatePortfolioProjectSchema))
    body: portfolioSchema.CreatePortfolioProjectInput,
  ) {
    return this.portfolioService.createProject(actor, body);
  }

  @Patch(':id')
  @RequirePermissions(PERMISSION_CODES.CMS_MANAGE)
  @ApiOperation({ summary: 'Perbarui data project portofolio' })
  @ApiOkResponse({ description: 'Project portofolio berhasil diperbarui' })
  async update(
    @CurrentActor() actor: actorType.ActiveActor,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(portfolioSchema.UpdatePortfolioProjectSchema))
    body: portfolioSchema.UpdatePortfolioProjectInput,
  ) {
    return this.portfolioService.updateProject(actor, id, body);
  }

  @Put(':id/members')
  @RequirePermissions(PERMISSION_CODES.CMS_MANAGE)
  @ApiOperation({
    summary: 'Sinkronkan daftar anggota tim & peran masing-masing pada project',
  })
  @ApiOkResponse({ description: 'Anggota tim project berhasil diperbarui' })
  async syncMembers(
    @CurrentActor() actor: actorType.ActiveActor,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(portfolioSchema.SyncPortfolioMembersSchema))
    body: portfolioSchema.SyncPortfolioMembersInput,
  ) {
    return this.portfolioService.syncMembers(actor, id, body);
  }

  @Delete(':id')
  @RequirePermissions(PERMISSION_CODES.CMS_MANAGE)
  @ApiOperation({ summary: 'Hapus project portofolio' })
  @ApiOkResponse({ description: 'Project portofolio berhasil dihapus' })
  async remove(
    @CurrentActor() actor: actorType.ActiveActor,
    @Param('id') id: string,
  ) {
    return this.portfolioService.deleteProject(actor, id);
  }
}