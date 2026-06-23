import { SetMetadata } from '@nestjs/common';

export const AUDIT_ACTION_KEY = 'auditAction';

/** Overrides the auto-derived audit action string for a route (e.g. "workflow.activated"). */
export const AuditAction = (action: string): MethodDecorator =>
  SetMetadata(AUDIT_ACTION_KEY, action);
