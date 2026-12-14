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
import { ZodValidationPipe } from '@common/pipes/zod-validation.pipe';
import { SWAGGER_SECURITY, SWAGGER_TAGS } from '@config/swagger.config';
import * as portfolioSchema from '../dto/portfolio.schema';
import { PortfolioService } from '../services/portfolio.service';

@ApiTags(SWAGGER_TAGS.USERS)
@ApiBearerAuth(SWAGGER_SECURITY.BEARER_JWT)
@Controller('portfolio/projects')
export class PortfolioController {
  constructor(private readonly portfolioService: PortfolioService) {}

  @Get()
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
  @ApiOperation({ summary: 'Ambil detail project portofolio berdasarkan ID' })
  @ApiOkResponse({ description: 'Detail project ditemukan' })
  async findOne(@Param('id') id: string) {
    return this.portfolioService.getProjectById(id);
  }

  @Post()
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
  @ApiOperation({ summary: 'Hapus project portofolio' })
  @ApiOkResponse({ description: 'Project portofolio berhasil dihapus' })
  async remove(
    @CurrentActor() actor: actorType.ActiveActor,
    @Param('id') id: string,
  ) {
    return this.portfolioService.deleteProject(actor, id);
  }
}
