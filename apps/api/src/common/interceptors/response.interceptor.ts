import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import type { ApiSuccess } from '@flowforge/types';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

/**
 * Wraps every successful handler return value in the standard success envelope:
 * `{ success: true, data }`. Errors are handled separately by the exception
 * filter. Handlers that need pagination can return `{ data, meta }` directly.
 */
@Injectable()
export class ResponseInterceptor<T> implements NestInterceptor<T, ApiSuccess<T>> {
  intercept(_context: ExecutionContext, next: CallHandler<T>): Observable<ApiSuccess<T>> {
    return next.handle().pipe(map((data): ApiSuccess<T> => ({ success: true, data })));
  }
}
