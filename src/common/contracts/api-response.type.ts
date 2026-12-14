import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export interface PaginationMeta {
  page: number;
  limit: number;
  totalItems: number;
  totalPages: number;
}

export interface ResponseMeta {
  statusCode: number;
  timestamp: string;
  version: string;
  pagination?: PaginationMeta;
}

export interface TraceMeta {
  traceId: string;
  requestId: string;
  durationMs: number;
}

export interface ApiSuccessEnvelope<T> {
  success: true;
  data: T;
  meta: ResponseMeta;
  trace: TraceMeta;
}

export interface ApiErrorDetail {
  path?: string;
  message: string;
  code?: string;
}

export interface ApiErrorBody {
  code: string;
  message: string;
  details?: ApiErrorDetail[];
}

export interface ApiErrorEnvelope {
  success: false;
  error: ApiErrorBody;
  meta: ResponseMeta;
  trace: TraceMeta;
}

export type ApiEnvelope<T> = ApiSuccessEnvelope<T> | ApiErrorEnvelope;

export class SwaggerPaginationMetaDto implements PaginationMeta {
  @ApiProperty({ example: 1 })
  page!: number;

  @ApiProperty({ example: 20 })
  limit!: number;

  @ApiProperty({ example: 42 })
  totalItems!: number;

  @ApiProperty({ example: 3 })
  totalPages!: number;
}

export class SwaggerResponseMetaDto implements ResponseMeta {
  @ApiProperty({ example: 200 })
  statusCode!: number;

  @ApiProperty({ example: '2026-12-14T10:22:00.000Z' })
  timestamp!: string;

  @ApiProperty({ example: 'v1' })
  version!: string;

  @ApiPropertyOptional({ type: SwaggerPaginationMetaDto })
  pagination?: SwaggerPaginationMetaDto;
}

export class SwaggerTraceMetaDto implements TraceMeta {
  @ApiProperty({ example: 'trc_8f9c2b1a4d6e' })
  traceId!: string;

  @ApiProperty({ example: 'req_8f9c2b1a4d6e' })
  requestId!: string;

  @ApiProperty({ example: 14 })
  durationMs!: number;
}

export class SwaggerErrorDetailDto implements ApiErrorDetail {
  @ApiPropertyOptional({ example: 'email' })
  path?: string;

  @ApiProperty({ example: 'Format email tidak valid' })
  message!: string;

  @ApiPropertyOptional({ example: 'invalid_string' })
  code?: string;
}

export class SwaggerErrorBodyDto implements ApiErrorBody {
  @ApiProperty({ example: 'VALIDATION_ERROR' })
  code!: string;

  @ApiProperty({ example: 'Validasi input gagal' })
  message!: string;

  @ApiPropertyOptional({ type: [SwaggerErrorDetailDto] })
  details?: SwaggerErrorDetailDto[];
}

export class SwaggerErrorEnvelopeDto implements ApiErrorEnvelope {
  @ApiProperty({ example: false })
  success!: false;

  @ApiProperty({ type: SwaggerErrorBodyDto })
  error!: SwaggerErrorBodyDto;

  @ApiProperty({ type: SwaggerResponseMetaDto })
  meta!: SwaggerResponseMetaDto;

  @ApiProperty({ type: SwaggerTraceMetaDto })
  trace!: SwaggerTraceMetaDto;
}
