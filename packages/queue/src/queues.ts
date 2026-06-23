import { Queue } from 'bullmq';
import { EXECUTION_QUEUE_NAME } from '@flowforge/types';
import { getRedisConnection } from './connection';

let executionQueue: Queue | undefined;

/** Lazily-created producer handle for the execution queue. */
export function getExecutionQueue(): Queue {
  if (!executionQueue) {
    executionQueue = new Queue(EXECUTION_QUEUE_NAME, { connection: getRedisConnection() });
  }
  return executionQueue;
}

export async function closeExecutionQueue(): Promise<void> {
  if (executionQueue) {
    await executionQueue.close();
    executionQueue = undefined;
  }
}

export { EXECUTION_QUEUE_NAME };
