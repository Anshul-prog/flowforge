import { Worker } from 'bullmq';
import IORedis from 'ioredis';
import { Prisma, prisma } from '@flowforge/db';
import { enqueueExecution, EXECUTION_QUEUE_NAME } from '@flowforge/queue';
import { ensureMemoryCollection } from '@flowforge/node-sdk';
import {
  EXECUTION_CHANNEL_PREFIX,
  ExecutionJobSchema,
  type ExecutionUpdateEvent,
  type WorkflowDefinition,
} from '@flowforge/types';
import { executeWorkflow, type Checkpoint } from './executor';
import { sendExecutionFailureAlert } from './mail';
import { logger } from './logger';

const REDIS_URL = process.env.REDIS_URL;
if (!REDIS_URL) {
  logger.error('REDIS_URL is not set — cannot start worker.');
  process.exit(1);
}

const workerConnection = new IORedis(REDIS_URL, { maxRetriesPerRequest: null, enableReadyCheck: false });
const publisher = new IORedis(REDIS_URL, { maxRetriesPerRequest: null, enableReadyCheck: false });

const checkpointKey = (executionId: string): string => `exec:cp:${executionId}`;

async function loadCheckpoint(executionId: string): Promise<Checkpoint | null> {
  const raw = await publisher.get(checkpointKey(executionId));
  return raw ? (JSON.parse(raw) as Checkpoint) : null;
}
async function saveCheckpoint(executionId: string, checkpoint: Checkpoint, delayMs: number): Promise<void> {
  await publisher.set(checkpointKey(executionId), JSON.stringify(checkpoint), 'EX', Math.ceil(delayMs / 1000) + 3600);
}
async function clearCheckpoint(executionId: string): Promise<void> {
  await publisher.del(checkpointKey(executionId));
}

const publishFor =
  (executionId: string) =>
  (event: ExecutionUpdateEvent): void => {
    void publisher.publish(`${EXECUTION_CHANNEL_PREFIX}${executionId}`, JSON.stringify(event));
  };

/** Runs (or resumes) an execution. Pausing on a delay persists a checkpoint and re-enqueues a delayed job. */
async function processExecution(jobData: unknown): Promise<void> {
  const job = ExecutionJobSchema.parse(jobData);
  const publish = publishFor(job.executionId);

  const execution = await prisma.execution.findUnique({
    where: { id: job.executionId },
    include: { workflow: true },
  });
  if (!execution) {
    throw new Error(`Execution ${job.executionId} not found.`);
  }
  const version = await prisma.workflowVersion.findUnique({ where: { id: job.workflowVersionId } });
  if (!version) {
    await prisma.execution
      .update({ where: { id: job.executionId }, data: { status: 'ERROR', finishedAt: new Date(), errorMessage: 'Workflow version not found.' } })
      .catch(() => undefined);
    throw new Error(`Workflow version ${job.workflowVersionId} not found.`);
  }

  const definition = version.definition as unknown as WorkflowDefinition;
  const checkpoint = await loadCheckpoint(job.executionId);
  const startedAt = execution.startedAt ?? new Date();
  await prisma.execution.update({
    where: { id: job.executionId },
    data: checkpoint ? { status: 'RUNNING' } : { status: 'RUNNING', startedAt },
  });
  if (!checkpoint) {
    publish({ executionId: job.executionId, status: 'RUNNING', timestamp: startedAt.toISOString() });
  }

  try {
    const result = await executeWorkflow({
      executionId: job.executionId,
      workflowId: job.workflowId,
      orgId: job.orgId,
      definition,
      inputData: job.inputData,
      publish,
      checkpoint: checkpoint ?? undefined,
    });

    if (result.status === 'paused') {
      await saveCheckpoint(job.executionId, result.checkpoint, result.delayMs);
      await enqueueExecution(
        {
          executionId: job.executionId,
          workflowId: job.workflowId,
          workflowVersionId: job.workflowVersionId,
          orgId: job.orgId,
          inputData: job.inputData,
          mode: job.mode,
        },
        { delayMs: result.delayMs },
      );
      await prisma.execution.update({ where: { id: job.executionId }, data: { status: 'WAITING' } });
      publish({ executionId: job.executionId, status: 'WAITING', message: `Paused for ${result.delayMs}ms`, timestamp: new Date().toISOString() });
      logger.info({ executionId: job.executionId, delayMs: result.delayMs }, 'Execution paused for delay');
      return;
    }

    await clearCheckpoint(job.executionId);
    const finishedAt = new Date();
    await prisma.execution.update({
      where: { id: job.executionId },
      data: {
        status: 'SUCCESS',
        finishedAt,
        durationMs: finishedAt.getTime() - startedAt.getTime(),
        outputData: result.outputData as unknown as Prisma.InputJsonValue,
      },
    });
    publish({ executionId: job.executionId, status: 'SUCCESS', timestamp: finishedAt.toISOString() });
    logger.info({ executionId: job.executionId, nodeRunCount: result.nodeRunCount }, 'Execution completed');
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const finishedAt = new Date();
    await clearCheckpoint(job.executionId).catch(() => undefined);
    await prisma.execution
      .update({
        where: { id: job.executionId },
        data: { status: 'ERROR', finishedAt, durationMs: finishedAt.getTime() - startedAt.getTime(), errorMessage: message },
      })
      .catch(() => undefined);
    publish({ executionId: job.executionId, status: 'ERROR', message, timestamp: finishedAt.toISOString() });
    void sendExecutionFailureAlert(job.executionId, job.orgId, execution.workflow.name, message);
    logger.error({ executionId: job.executionId, err: message }, 'Execution failed');
    throw error;
  }
}

const worker = new Worker(EXECUTION_QUEUE_NAME, (job) => processExecution(job.data), {
  connection: workerConnection,
  concurrency: 5,
});
worker.on('ready', () => logger.info(`Worker ready — listening on "${EXECUTION_QUEUE_NAME}"`));
worker.on('failed', (job, err) => logger.warn({ jobId: job?.id, err: err.message }, 'Job failed'));
worker.on('error', (err) => logger.error({ err: err.message }, 'Worker error'));

async function shutdown(): Promise<void> {
  logger.info('Shutting down worker...');
  await worker.close();
  await publisher.quit();
  await workerConnection.quit();
  await prisma.$disconnect();
  process.exit(0);
}
process.on('SIGINT', () => void shutdown());
process.on('SIGTERM', () => void shutdown());

// Ensure the Qdrant vector-memory collection exists (best-effort; memory features degrade gracefully).
void ensureMemoryCollection()
  .then(() => logger.info('Qdrant memory collection ready'))
  .catch((error) => logger.warn({ err: String(error) }, 'Qdrant ensureMemoryCollection failed'));

logger.info('FlowForge worker starting...');
