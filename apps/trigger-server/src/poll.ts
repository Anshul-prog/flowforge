import { createHash } from 'crypto';
import { prisma } from '@flowforge/db';
import { enqueueExecution } from '@flowforge/queue';
import { acquireLock, redis } from './redis';
import { logger } from './logger';

const POLL_INTERVAL_MS = 30_000;

/** Starts the polling loop: every 30s, check each active POLL trigger's URL and
 * fire an execution when the response content changes (hash comparison). */
export function startPolling(): void {
  setInterval(() => void pollOnce(), POLL_INTERVAL_MS);
  logger.info({ intervalMs: POLL_INTERVAL_MS }, 'Polling loop started');
}

async function pollOnce(): Promise<void> {
  const triggers = await prisma.workflowTrigger.findMany({
    where: { type: 'POLL', isActive: true },
    include: { workflow: true },
  });
  for (const trigger of triggers) {
    const config = (trigger.config ?? {}) as { url?: string };
    if (!config.url) {
      continue;
    }
    if (!(await acquireLock(`poll-lock:${trigger.id}`, 25))) {
      continue;
    }
    try {
      const response = await fetch(config.url);
      const text = await response.text();
      const hash = createHash('sha256').update(text).digest('hex');
      const hashKey = `poll-hash:${trigger.id}`;
      const previous = await redis.get(hashKey);
      await redis.set(hashKey, hash);

      if (previous && previous !== hash) {
        const workflow = trigger.workflow;
        if (!workflow.activeVersionId || !workflow.isActive) {
          continue;
        }
        let body: unknown = text;
        try {
          body = JSON.parse(text);
        } catch {
          // keep raw text
        }
        const execution = await prisma.execution.create({
          data: {
            orgId: workflow.orgId,
            workflowId: workflow.id,
            versionId: workflow.activeVersionId,
            triggeredBy: 'POLL',
            status: 'PENDING',
            mode: 'PRODUCTION',
            inputData: { body } as never,
          },
        });
        await enqueueExecution({
          executionId: execution.id,
          workflowId: workflow.id,
          workflowVersionId: workflow.activeVersionId,
          orgId: workflow.orgId,
          inputData: { body: body as unknown },
          mode: 'production',
        });
        await prisma.workflowTrigger.update({ where: { id: trigger.id }, data: { lastFiredAt: new Date() } });
        logger.info({ triggerId: trigger.id, executionId: execution.id }, 'Poll detected change; fired');
      }
    } catch (error) {
      logger.warn({ triggerId: trigger.id, err: String(error) }, 'Poll failed');
    }
  }
}
