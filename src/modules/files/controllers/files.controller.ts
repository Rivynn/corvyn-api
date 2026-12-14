import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Res,
  StreamableFile,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import type { Response } from 'express';
import * as actorType from '@common/contracts/actor.type';
import { CurrentActor } from '@common/decorators/current-actor.decorator';
import { Public } from '@common/decorators/public.decorator';
import { RequirePermissions } from '@common/decorators/require-permissions.decorator';
import { SkipEnvelope } from '@common/decorators/skip-envelope.decorator';
import { PermissionsGuard } from '@common/guards/permissions.guard';
import { ZodValidationPipe } from '@common/pipes/zod-validation.pipe';
import { SWAGGER_SECURITY } from '@config/swagger.config';
import { PERMISSION_CODES } from '@modules/rbac/types/rbac.types';
import * as uploadFileDto from '../dto/upload-file.dto';
import { FilesService } from '../services/files.service';

interface MulterUploadedFile {
  originalname: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
}

@ApiTags('Files')
@UseGuards(PermissionsGuard)
@Controller('files')
export class FilesController {
  constructor(private readonly filesService: FilesService) {}

  @Post('upload')
  @ApiBearerAuth(SWAGGER_SECURITY.BEARER_JWT)
  @UseInterceptors(FileInterceptor('file'))
  @ApiConsumes('multipart/form-data')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Upload file (PUBLIC / PRIVATE / ENCRYPTED)',
  })
  @ApiBody({
    description: 'Upload file dengan mode PUBLIC, PRIVATE, atau ENCRYPTED',
    schema: {
      type: 'object',
      required: ['file'],
      properties: {
        file: {
          type: 'string',
          format: 'binary',
          description: 'File yang akan diupload (gambar/dokumen)',
        },
        visibility: {
          type: 'string',
          enum: ['PUBLIC', 'PRIVATE', 'ENCRYPTED'],
          default: 'PRIVATE',
          description: 'Visibilitas dan mode keamanan file',
        },
        purpose: {
          type: 'string',
          example: 'avatar',
          description: 'Tujuan penggunaan file (opsional, misal: avatar)',
        },
      },
    },
  })
  async upload(
    @CurrentActor() actor: actorType.ActiveActor,
    @UploadedFile() file: MulterUploadedFile | undefined,
    @Body(new ZodValidationPipe(uploadFileDto.UploadFileMetadataSchema))
    body: uploadFileDto.UploadFileMetadataInput,
  ) {
    if (!file || !file.buffer || file.size <= 0) {
      throw new BadRequestException(
        'File upload wajib disertakan dan tidak boleh kosong',
      );
    }

    return this.filesService.uploadFile({
      ownerId: actor.userId,
      ownerPublicId: actor.publicId ?? null,
      visibility: body.visibility,
      purpose: body.purpose ?? null,
      originalName: file.originalname || 'upload.bin',
      mimeType: file.mimetype || 'application/octet-stream',
      sizeBytes: file.size,
      buffer: file.buffer,
    });
  }

  @Get('public/:publicId')
  @Public()
  @SkipEnvelope()
  @ApiOperation({
    summary:
      'Ambil file publik berdasarkan publicId (avatar, katalog, gambar notifikasi)',
  })
  async getPublic(
    @Param('publicId') rawPublicId: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<StreamableFile> {
    const publicId = (rawPublicId ?? '').trim();
    if (!publicId || publicId.includes('..') || publicId.includes('/')) {
      throw new BadRequestException('publicId file publik tidak valid');
    }

    const streamData =
      await this.filesService.getPublicFileByPublicId(publicId);
    res.setHeader(
      'Content-Type',
      streamData.mimeType || 'application/octet-stream',
    );
    res.setHeader('Cache-Control', 'public, max-age=86400');
    return new StreamableFile(streamData.buffer);
  }

  @Get(':id')
  @ApiBearerAuth(SWAGGER_SECURITY.BEARER_JWT)
  @ApiOperation({ summary: 'Ambil metadata file berdasarkan ID' })
  @ApiOkResponse({ description: 'Metadata file ditemukan' })
  async getMeta(
    @Param('id') id: string,
    @CurrentActor() actor: actorType.ActiveActor,
  ) {
    return this.filesService.getMetadata(id, actor);
  }

  @Get(':id/content')
  @SkipEnvelope()
  @ApiBearerAuth(SWAGGER_SECURITY.BEARER_JWT)
  @ApiOperation({
    summary: 'Stream konten file PRIVATE atau dekripsi file ENCRYPTED',
  })
  async getContent(
    @Param('id') id: string,
    @CurrentActor() actor: actorType.ActiveActor,
    @Res({ passthrough: true }) res: Response,
  ): Promise<StreamableFile> {
    const streamData = await this.filesService.getContentStream(id, actor);
    res.setHeader(
      'Content-Type',
      streamData.mimeType || 'application/octet-stream',
    );
    res.setHeader(
      'Content-Disposition',
      `inline; filename="${encodeURIComponent(streamData.fileName)}"`,
    );
    return new StreamableFile(streamData.buffer);
  }

  @Delete(':id')
  @RequirePermissions(PERMISSION_CODES.CMS_MANAGE)
  @ApiBearerAuth(SWAGGER_SECURITY.BEARER_JWT)
  @ApiOperation({ summary: 'Hapus file beserta fisik penyimpanannya' })
  async remove(
    @Param('id') id: string,
    @CurrentActor() actor: actorType.ActiveActor,
  ) {
    return this.filesService.deleteFile(id, actor);
  }
}
