import { createHmac, timingSafeEqual } from 'crypto';
import type { Request, Response } from 'express';
import { Prisma, prisma } from '@flowforge/db';
import { enqueueExecution } from '@flowforge/queue';
import { logger } from './logger';

type RawBodyRequest = Request & { rawBody?: Buffer };

/**
 * POST /webhooks/:path — looks up the WorkflowTrigger by webhookPath, optionally
 * verifies an HMAC-SHA256 signature (when the trigger config has a `secret`),
 * then creates an Execution and enqueues it. Responds 202 with the executionId.
 */
export async function handleWebhook(req: Request, res: Response): Promise<void> {
  const path = req.params.path;
  const trigger = await prisma.workflowTrigger.findFirst({
    where: { webhookPath: path, type: 'WEBHOOK', isActive: true },
    include: { workflow: true },
  });
  if (!trigger) {
    res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Webhook not found.' } });
    return;
  }

  const config = (trigger.config ?? {}) as { secret?: string };
  if (config.secret) {
    const signature = req.header('x-flowforge-signature') ?? '';
    const expected = createHmac('sha256', config.secret)
      .update((req as RawBodyRequest).rawBody ?? Buffer.alloc(0))
      .digest('hex');
    if (!safeEqual(signature, expected)) {
      res.status(401).json({ success: false, error: { code: 'UNAUTHENTICATED', message: 'Invalid signature.' } });
      return;
    }
  }

  const workflow = trigger.workflow;
  if (!workflow.activeVersionId || !workflow.isActive) {
    res.status(409).json({ success: false, error: { code: 'CONFLICT', message: 'Workflow is not active.' } });
    return;
  }

  const inputData = jsonSafe({ headers: req.headers, query: req.query, body: req.body });
  const execution = await prisma.execution.create({
    data: {
      orgId: workflow.orgId,
      workflowId: workflow.id,
      versionId: workflow.activeVersionId,
      triggeredBy: 'WEBHOOK',
      status: 'PENDING',
      mode: 'PRODUCTION',
      inputData: inputData as Prisma.InputJsonValue,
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
  logger.info({ triggerId: trigger.id, executionId: execution.id }, 'Webhook fired');
  res.status(202).json({ success: true, data: { executionId: execution.id } });
}

function jsonSafe(value: unknown): Record<string, unknown> {
  return JSON.parse(JSON.stringify(value)) as Record<string, unknown>;
}

function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}
