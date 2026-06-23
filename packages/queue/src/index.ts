/**
 * @flowforge/queue — BullMQ wiring for the execution pipeline: a shared Redis
 * connection, the execution queue handle, and a typed producer.
 */
export { getRedisConnection, closeRedisConnection } from './connection';
export { getExecutionQueue, closeExecutionQueue, EXECUTION_QUEUE_NAME } from './queues';
export { enqueueExecution } from './producer';
