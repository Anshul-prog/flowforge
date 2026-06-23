import { ExecutionJobSchema, type ExecutionJob } from '@flowforge/types';
import { getExecutionQueue } from './queues';

/**
 * Enqueues a workflow execution job. The payload is validated against
 * ExecutionJobSchema before being added. Returns the BullMQ job id.
 */
export async function enqueueExecution(
  job: ExecutionJob,
  opts?: { delayMs?: number },
): Promise<string> {
  const payload = ExecutionJobSchema.parse(job);
  const added = await getExecutionQueue().add('execute', payload, {
    delay: opts?.delayMs,
    attempts: 1,
    removeOnComplete: 1000,
    removeOnFail: 5000,
  });
  return added.id ?? payload.executionId;
}
