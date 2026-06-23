import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';
import { ApiErrorCode } from '@flowforge/types';
import type { ZodSchema } from 'zod';

/**
 * Validates and parses an incoming payload against a Zod schema. On failure it
 * throws a 400 carrying the canonical VALIDATION_ERROR code and field-level
 * details, which the global exception filter renders into the error envelope.
 */
@Injectable()
export class ZodValidationPipe<T> implements PipeTransform<unknown, T> {
  constructor(private readonly schema: ZodSchema<T>) {}

  transform(value: unknown): T {
    const result = this.schema.safeParse(value);
    if (!result.success) {
      throw new BadRequestException({
        code: ApiErrorCode.VALIDATION_ERROR,
        message: 'Validation failed',
        details: result.error.flatten(),
      });
    }
    return result.data;
  }
}
