import { z } from 'zod';

/**
 * Runtime + compile-time mirrors of the Prisma enums. Defined with Zod so the
 * same definition can validate API inputs and derive the TypeScript type via
 * `z.infer`. These MUST stay in sync with packages/db/prisma/schema.prisma.
 */

export const PlanSchema = z.enum(['FREE', 'STARTER', 'PRO', 'BUSINESS', 'ENTERPRISE']);
export type Plan = z.infer<typeof PlanSchema>;

export const OrgRoleSchema = z.enum(['OWNER', 'ADMIN', 'BUILDER', 'VIEWER']);
export type OrgRole = z.infer<typeof OrgRoleSchema>;

export const TriggerTypeSchema = z.enum(['WEBHOOK', 'CRON', 'MANUAL', 'POLL', 'SUB_WORKFLOW']);
export type TriggerType = z.infer<typeof TriggerTypeSchema>;

export const ExecutionStatusSchema = z.enum([
  'PENDING',
  'RUNNING',
  'SUCCESS',
  'ERROR',
  'CANCELLED',
  'WAITING',
]);
export type ExecutionStatus = z.infer<typeof ExecutionStatusSchema>;

export const ExecutionModeSchema = z.enum(['PRODUCTION', 'TEST', 'MANUAL']);
export type ExecutionMode = z.infer<typeof ExecutionModeSchema>;
