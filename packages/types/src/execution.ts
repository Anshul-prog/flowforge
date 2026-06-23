import { z } from 'zod';
import { ExecutionStatusSchema } from './enums';

/**
 * The BullMQ job payload enqueued for the worker. `mode` is intentionally the
 * lowercase variant used on the queue, distinct from the Prisma ExecutionMode
 * enum stored on the Execution record.
 */
export const ExecutionJobSchema = z.object({
  executionId: z.string(),
  workflowId: z.string(),
  workflowVersionId: z.string(),
  orgId: z.string(),
  inputData: z.record(z.unknown()).default({}),
  mode: z.enum(['production', 'test']),
});
export type ExecutionJob = z.infer<typeof ExecutionJobSchema>;

/** Name of the BullMQ queue the worker consumes. */
export const EXECUTION_QUEUE_NAME = 'execution-jobs';

/** Redis pub/sub channel prefix the worker publishes live updates to. */
export const EXECUTION_CHANNEL_PREFIX = 'execution:';

/**
 * Live execution update streamed worker -> Redis -> API -> WebSocket/SSE.
 */
export const ExecutionUpdateEventSchema = z.object({
  executionId: z.string(),
  status: ExecutionStatusSchema,
  nodeId: z.string().optional(),
  nodeStatus: ExecutionStatusSchema.optional(),
  message: z.string().optional(),
  /** UTC ISO 8601 timestamp. */
  timestamp: z.string(),
});
export type ExecutionUpdateEvent = z.infer<typeof ExecutionUpdateEventSchema>;
