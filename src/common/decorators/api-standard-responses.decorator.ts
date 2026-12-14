import { applyDecorators, HttpStatus, Type } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiExtraModels,
  ApiResponse,
  getSchemaPath,
} from '@nestjs/swagger';
import {
  SwaggerErrorEnvelopeDto,
  SwaggerResponseMetaDto,
  SwaggerTraceMetaDto,
} from '../contracts/api-response.type';
import { SWAGGER_SECURITY } from '@config/swagger.config';

export interface ApiEnvelopeResponseOptions<TModel extends Type<unknown>> {
  status?: HttpStatus;
  description: string;
  model?: TModel;
  isArray?: boolean;
  isPaginated?: boolean;
  isPublic?: boolean;
}

export function ApiEnvelopeResponse<TModel extends Type<unknown>>(
  options: ApiEnvelopeResponseOptions<TModel>,
) {
  const status = options.status ?? HttpStatus.OK;
  const extraModels: Type<unknown>[] = [
    SwaggerResponseMetaDto,
    SwaggerTraceMetaDto,
    SwaggerErrorEnvelopeDto,
  ];

  if (options.model) {
    extraModels.push(options.model);
  }

  const dataSchema = options.model
    ? options.isArray
      ? { type: 'array', items: { $ref: getSchemaPath(options.model) } }
      : { $ref: getSchemaPath(options.model) }
    : { type: 'object', nullable: true };

  const decorators: MethodDecorator[] = [
    ApiExtraModels(...extraModels),
    ApiResponse({
      status,
      description: options.description,
      schema: {
        type: 'object',
        required: ['success', 'data', 'meta', 'trace'],
        properties: {
          success: { type: 'boolean', example: true },
          data: dataSchema,
          meta: { $ref: getSchemaPath(SwaggerResponseMetaDto) },
          trace: { $ref: getSchemaPath(SwaggerTraceMetaDto) },
        },
      },
    }),
    ApiResponse({
      status: HttpStatus.BAD_REQUEST,
      description: 'Validasi input gagal (Zod / parameter tidak valid)',
      type: SwaggerErrorEnvelopeDto,
    }),
    ApiResponse({
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      description: 'Kesalahan internal server',
      type: SwaggerErrorEnvelopeDto,
    }),
  ];

  if (!options.isPublic) {
    decorators.push(
      ApiBearerAuth(SWAGGER_SECURITY.BEARER_JWT),
      ApiResponse({
        status: HttpStatus.UNAUTHORIZED,
        description: 'Token tidak valid atau sesi kedaluwarsa',
        type: SwaggerErrorEnvelopeDto,
      }),
      ApiResponse({
        status: HttpStatus.FORBIDDEN,
        description: 'Role tidak memiliki izin akses',
        type: SwaggerErrorEnvelopeDto,
      }),
    );
  }

  return applyDecorators(...decorators);
}
