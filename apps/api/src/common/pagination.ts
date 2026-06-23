import type { PaginationMeta } from '@flowforge/types';

/** Marker wrapper a service returns so the ResponseInterceptor emits a top-level `meta`. */
export interface PaginatedResult<T> {
  __paginated: true;
  data: T[];
  meta: PaginationMeta;
}

export function paginated<T>(data: T[], meta: PaginationMeta): PaginatedResult<T> {
  return { __paginated: true, data, meta };
}

export function isPaginated(value: unknown): value is PaginatedResult<unknown> {
  return (
    typeof value === 'object' &&
    value !== null &&
    (value as { __paginated?: unknown }).__paginated === true
  );
}
