import { Worker } from 'bullmq';
import IORedis from 'ioredis';
import { Prisma, prisma } from '@flowforge/db';
import { EXECUTION_QUEUE_NAME } from '@flowforge/queue';
import {
  EXECUTION_CHANNEL_PREFIX,
  ExecutionJobSchema,
  type ExecutionUpdateEvent,
  type WorkflowDefinition,
} from '@flowforge/types';
import { executeWorkflow } from './executor';
import { logger } from './logger';

const REDIS_URL = process.env.REDIS_URL;
if (!REDIS_URL) {
  logger.error('REDIS_URL is not set — cannot start worker.');
  process.exit(1);
}

const workerConnection = new IORedis(REDIS_URL, { maxRetriesPerRequest: null, enableReadyCheck: false });
const publisher = new IORedis(REDIS_URL, { maxRetriesPerRequest: null, enableReadyCheck: false });

const publishFor =
  (executionId: string) =>
  (event: ExecutionUpdateEvent): void => {
    void publisher.publish(`${EXECUTION_CHANNEL_PREFIX}${executionId}`, JSON.stringify(event));
  };

/** Loads the workflow version, marks the Execution RUNNING, runs the DAG, and records the terminal state. */
async function processExecution(jobData: unknown): Promise<void> {
  const job = ExecutionJobSchema.parse(jobData);
  const publish = publishFor(job.executionId);

  const version = await prisma.workflowVersion.findUnique({ where: { id: job.workflowVersionId } });
  if (!version) {
    await prisma.execution
      .update({
        where: { id: job.executionId },
        data: { status: 'ERROR', finishedAt: new Date(), errorMessage: 'Workflow version not found.' },
      })
      .catch(() => undefined);
    throw new Error(`Workflow version ${job.workflowVersionId} not found.`);
  }

  const definition = version.definition as unknown as WorkflowDefinition;
  const startedAt = new Date();
  await prisma.execution.update({ where: { id: job.executionId }, data: { status: 'RUNNING', startedAt } });
  publish({ executionId: job.executionId, status: 'RUNNING', timestamp: startedAt.toISOString() });

  try {
    const { outputData, nodeRunCount } = await executeWorkflow({
      executionId: job.executionId,
      workflowId: job.workflowId,
      orgId: job.orgId,
      definition,
      inputData: job.inputData,
      publish,
    });
    const finishedAt = new Date();
    await prisma.execution.update({
      where: { id: job.executionId },
      data: {
        status: 'SUCCESS',
        finishedAt,
        durationMs: finishedAt.getTime() - startedAt.getTime(),
        outputData: outputData as unknown as Prisma.InputJsonValue,
      },
    });
    publish({ executionId: job.executionId, status: 'SUCCESS', timestamp: finishedAt.toISOString() });
    logger.info({ executionId: job.executionId, nodeRunCount }, 'Execution completed');
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const finishedAt = new Date();
    await prisma.execution
      .update({
        where: { id: job.executionId },
        data: {
          status: 'ERROR',
          finishedAt,
          durationMs: finishedAt.getTime() - startedAt.getTime(),
          errorMessage: message,
        },
      })
      .catch(() => undefined);
    publish({ executionId: job.executionId, status: 'ERROR', message, timestamp: finishedAt.toISOString() });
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

logger.info('FlowForge worker starting...');
