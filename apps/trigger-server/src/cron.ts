import { schedule, validate } from 'node-cron';
import { prisma } from '@flowforge/db';
import { enqueueExecution } from '@flowforge/queue';
import { acquireLock } from './redis';
import { logger } from './logger';

/**
 * Loads active CRON triggers and schedules them with node-cron. Each fire takes a
 * short-lived Redis lock (SET NX EX) so that with multiple trigger-server
 * instances, only one actually enqueues the execution per tick.
 */
export async function startCronScheduler(): Promise<void> {
  const triggers = await prisma.workflowTrigger.findMany({
    where: { type: 'CRON', isActive: true },
  });
  let scheduled = 0;
  for (const trigger of triggers) {
    const expression = (trigger.config as { cron?: string } | null)?.cron;
    if (!expression || !validate(expression)) {
      logger.warn({ triggerId: trigger.id, expression }, 'Invalid/missing cron expression; skipping');
      continue;
    }
    schedule(expression, () => void fireCron(trigger.id));
    scheduled += 1;
  }
  logger.info({ scheduled }, 'Cron triggers scheduled');
}

async function fireCron(triggerId: string): Promise<void> {
  const minuteBucket = Math.floor(Date.now() / 60_000);
  if (!(await acquireLock(`cron-lock:${triggerId}:${minuteBucket}`, 55))) {
    return; // another instance handled this tick
  }
  const trigger = await prisma.workflowTrigger.findUnique({
    where: { id: triggerId },
    include: { workflow: true },
  });
  if (!trigger?.isActive) {
    return;
  }
  const workflow = trigger.workflow;
  if (!workflow.activeVersionId || !workflow.isActive) {
    return;
  }
  const inputData = { firedAt: new Date().toISOString() };
  const execution = await prisma.execution.create({
    data: {
      orgId: workflow.orgId,
      workflowId: workflow.id,
      versionId: workflow.activeVersionId,
      triggeredBy: 'CRON',
      status: 'PENDING',
      mode: 'PRODUCTION',
      inputData,
    },
  });
  await enqueueExecution({
    executionId: execution.id,
    workflowId: workflow.id,
    workflowVersionId: workflow.activeVersionId,
    orgId: workflow.orgId,
    inputData,
    mode: 'production',
  });
  await prisma.workflowTrigger.update({ where: { id: trigger.id }, data: { lastFiredAt: new Date() } });
  logger.info({ triggerId, executionId: execution.id }, 'Cron trigger fired');
}
