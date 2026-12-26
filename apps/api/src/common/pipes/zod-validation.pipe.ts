import { HttpStatus, PipeTransform } from '@nestjs/common';
import { ZodSchema } from 'zod';
import { DomainException } from '../utils/domain.exception';

export class ZodValidationPipe<T> implements PipeTransform<unknown, T> {
  constructor(private readonly schema: ZodSchema<T>) {}

  transform(value: unknown): T {
    const result = this.schema.safeParse(value);
    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      }));
      throw new DomainException(
        'VALIDATION_ERROR',
        'One or more fields are invalid.',
        HttpStatus.BAD_REQUEST,
        details,
      );
    }
    return result.data;
  }
}
