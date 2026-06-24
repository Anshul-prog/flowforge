import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus } from '@nestjs/common';
import { Prisma } from '@flowforge/db';
import { ApiErrorCode } from '@flowforge/types';
import type { Response } from 'express';
import { PinoLogger } from 'nestjs-pino';
import { ZodError } from 'zod';

interface MappedError {
  status: number;
  code: string;
  message: string;
  details?: unknown;
}

/**
 * Catches every error and renders the standard failure envelope
 * `{ success: false, error: { code, message, details? } }`. Maps HttpExceptions,
 * Zod validation errors, and known Prisma errors to appropriate status codes;
 * everything else becomes a 500. 5xx are logged at error level, 4xx at warn.
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  constructor(private readonly logger: PinoLogger) {
    this.logger.setContext(AllExceptionsFilter.name);
  }

  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const response = http.getResponse<Response>();
    const requestId = http.getRequest<{ id?: string | number }>().id;
    const mapped = this.mapException(exception);

    if (mapped.status >= HttpStatus.INTERNAL_SERVER_ERROR) {
      this.logger.error({ err: exception, requestId }, 'Unhandled exception');
    } else {
      this.logger.warn({ code: mapped.code, status: mapped.status, requestId }, mapped.message);
    }

    response.status(mapped.status).json({
      success: false,
      error: { code: mapped.code, message: mapped.message, details: mapped.details, requestId },
    });
  }

  private mapException(exception: unknown): MappedError {
    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const res = exception.getResponse();
      if (typeof res === 'object' && res !== null) {
        const obj = res as Record<string, unknown>;
        return {
          status,
          code: typeof obj.code === 'string' ? obj.code : statusToCode(status),
          message: extractMessage(obj) ?? exception.message,
          details: obj.details,
        };
      }
      return {
        status,
        code: statusToCode(status),
        message: typeof res === 'string' ? res : exception.message,
      };
    }

    if (exception instanceof ZodError) {
      return {
        status: HttpStatus.BAD_REQUEST,
        code: ApiErrorCode.VALIDATION_ERROR,
        message: 'Validation failed',
        details: exception.flatten(),
      };
    }

    if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      return mapPrismaError(exception);
    }

    return {
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      code: ApiErrorCode.INTERNAL_ERROR,
      message: exception instanceof Error ? exception.message : 'Internal server error',
    };
  }
}

function extractMessage(obj: Record<string, unknown>): string | undefined {
  if (typeof obj.message === 'string') return obj.message;
  if (Array.isArray(obj.message)) return obj.message.join(', ');
  return undefined;
}

function statusToCode(status: number): string {
  switch (status) {
    case HttpStatus.BAD_REQUEST:
      return ApiErrorCode.VALIDATION_ERROR;
    case HttpStatus.UNAUTHORIZED:
      return ApiErrorCode.UNAUTHENTICATED;
    case HttpStatus.FORBIDDEN:
      return ApiErrorCode.UNAUTHORIZED;
    case HttpStatus.NOT_FOUND:
      return ApiErrorCode.NOT_FOUND;
    case HttpStatus.CONFLICT:
      return ApiErrorCode.CONFLICT;
    case HttpStatus.TOO_MANY_REQUESTS:
      return ApiErrorCode.RATE_LIMITED;
    default:
      return status >= HttpStatus.INTERNAL_SERVER_ERROR
        ? ApiErrorCode.INTERNAL_ERROR
        : ApiErrorCode.VALIDATION_ERROR;
  }
}

function mapPrismaError(error: Prisma.PrismaClientKnownRequestError): MappedError {
  switch (error.code) {
    case 'P2002':
      return {
        status: HttpStatus.CONFLICT,
        code: ApiErrorCode.CONFLICT,
        message: 'A record with these details already exists.',
      };
    case 'P2025':
      return {
        status: HttpStatus.NOT_FOUND,
        code: ApiErrorCode.NOT_FOUND,
        message: 'The requested resource was not found.',
      };
    default:
      return {
        status: HttpStatus.BAD_REQUEST,
        code: ApiErrorCode.VALIDATION_ERROR,
        message: `Database error (${error.code}).`,
      };
  }
}
