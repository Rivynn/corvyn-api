import { HttpStatus } from '@nestjs/common';
import { ApiErrorDetail } from '../contracts/api-response.type';
import { ERROR_CODES, ErrorCode } from './error-codes';

export interface DomainExceptionOptions {
  code: ErrorCode;
  message: string;
  statusCode?: HttpStatus;
  details?: ApiErrorDetail[];
  cause?: unknown;
}

export class DomainException extends Error {
  public readonly code: ErrorCode;
  public readonly statusCode: HttpStatus;
  public readonly details?: ApiErrorDetail[];

  constructor(options: DomainExceptionOptions) {
    super(options.message, { cause: options.cause });
    this.name = new.target.name;
    this.code = options.code;
    this.statusCode = options.statusCode ?? HttpStatus.BAD_REQUEST;
    this.details = options.details;
  }

  static notFound(entityName: string, identifier?: string): DomainException {
    const suffix = identifier ? ` (${identifier})` : '';
    return new DomainException({
      code: ERROR_CODES.RESOURCE_NOT_FOUND,
      message: `${entityName}${suffix} tidak ditemukan`,
      statusCode: HttpStatus.NOT_FOUND,
    });
  }

  static conflict(
    message: string,
    details?: ApiErrorDetail[],
  ): DomainException {
    return new DomainException({
      code: ERROR_CODES.RESOURCE_CONFLICT,
      message,
      statusCode: HttpStatus.CONFLICT,
      details,
    });
  }

  static invalidTransition(
    fromState: string,
    toState: string,
    entityName = 'Resource',
  ): DomainException {
    return new DomainException({
      code: ERROR_CODES.INVALID_STATE_TRANSITION,
      message: `Transisi status ${entityName} dari "${fromState}" ke "${toState}" tidak diizinkan`,
      statusCode: HttpStatus.UNPROCESSABLE_ENTITY,
    });
  }
}
