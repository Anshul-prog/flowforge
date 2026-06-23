import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { ApiSuccess } from '@flowforge/types';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { isPaginated } from '../pagination';
import { SKIP_ENVELOPE } from '../decorators/raw-response.decorator';

/**
 * Wraps successful handler results in `{ success: true, data }` (lifting `meta`
 * from {@link paginated} results). Routes marked `@RawResponse()` — e.g. SSE
 * streams — pass through untouched.
 */
@Injectable()
export class ResponseInterceptor implements NestInterceptor {
  constructor(private readonly reflector: Reflector) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const skip = this.reflector.getAllAndOverride<boolean>(SKIP_ENVELOPE, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (skip) {
      return next.handle();
    }
    return next.handle().pipe(
      map(
        (payload): ApiSuccess<unknown> =>
          isPaginated(payload)
            ? { success: true, data: payload.data, meta: payload.meta }
            : { success: true, data: payload },
      ),
    );
  }
}
