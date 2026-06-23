import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { PrismaService } from '../../prisma/prisma.service';
import { AUDIT_ACTION_KEY } from '../decorators/audit-action.decorator';

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
const METHOD_VERB: Record<string, string> = {
  POST: 'created',
  PUT: 'updated',
  PATCH: 'updated',
  DELETE: 'deleted',
};

/**
 * Writes an AuditLog row after every successful mutating, authenticated request.
 * The action defaults to `<resource>.<verb>` derived from the route (e.g.
 * `workflow.created`) but can be overridden with `@AuditAction()`. Audit writes
 * are fire-and-forget so they never delay or break the response. Must run inner
 * of the ResponseInterceptor so it sees the raw handler result (for resourceId).
 */
@Injectable()
export class AuditInterceptor implements NestInterceptor {
  constructor(
    private readonly prisma: PrismaService,
    private readonly reflector: Reflector,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const req = context.switchToHttp().getRequest<Request>();
    if (!MUTATING_METHODS.has(req.method) || !req.user?.orgId) {
      return next.handle();
    }
    const override = this.reflector.getAllAndOverride<string>(AUDIT_ACTION_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    return next.handle().pipe(tap((result) => void this.write(req, override, result)));
  }

  private async write(req: Request, override: string | undefined, result: unknown): Promise<void> {
    const user = req.user;
    if (!user?.orgId) {
      return;
    }
    try {
      await this.prisma.auditLog.create({
        data: {
          orgId: user.orgId,
          actorId: user.userId,
          action: override ?? deriveAction(req),
          resourceId: (req.params?.id as string | undefined) ?? extractId(result) ?? null,
          ipAddress: req.ip ?? null,
          metadata: { method: req.method, path: (req.originalUrl ?? req.url).split('?')[0] },
        },
      });
    } catch {
      // Audit logging must never break the request flow.
    }
  }
}

function deriveAction(req: Request): string {
  const segments = (req.path || req.url).split('?')[0].split('/').filter(Boolean);
  const versionIdx = segments.indexOf('v1');
  const resource = versionIdx >= 0 ? segments[versionIdx + 1] : segments[0];
  const singular = resource ? resource.replace(/s$/, '') : 'resource';
  return `${singular}.${METHOD_VERB[req.method] ?? 'changed'}`;
}

function extractId(result: unknown): string | undefined {
  if (result && typeof result === 'object' && 'id' in result) {
    const id = (result as { id: unknown }).id;
    return typeof id === 'string' ? id : undefined;
  }
  return undefined;
}
