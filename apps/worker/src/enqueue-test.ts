/* eslint-disable no-console -- dev test harness */
import { Prisma, prisma } from '@flowforge/db';
import { enqueueExecution } from '@flowforge/queue';
import { logger } from './logger';

/**
 * Manually enqueues one execution end-to-end against a freshly-created test
 * workflow that exercises the DAG executor without any external dependency:
 *   manual-trigger -> set-data -> code-js -> IF (true branch) -> set-data
 * Run the worker first, then `pnpm --filter @flowforge/worker enqueue-test`.
 */
const TEST_DEFINITION = {
  nodes: [
    { id: 'trigger', type: 'manual-trigger', position: { x: 0, y: 0 }, data: { config: {} } },
    {
      id: 'set',
      type: 'set-data',
      position: { x: 220, y: 0 },
      data: { config: { fields: [{ name: 'greeting', value: 'hello' }, { name: 'count', value: 3 }] } },
    },
    {
      id: 'code',
      type: 'code-js',
      position: { x: 440, y: 0 },
      data: {
        config: {
          code: 'return { doubled: $json.count * 2, greeting: String($json.greeting).toUpperCase() };',
        },
      },
    },
    {
      id: 'branch',
      type: 'if-condition',
      position: { x: 660, y: 0 },
      data: { config: { expression: '$json.doubled > 4' } },
    },
    {
      id: 'big',
      type: 'set-data',
      position: { x: 880, y: 0 },
      data: { config: { fields: [{ name: 'size', value: 'big' }] } },
    },
  ],
  edges: [
    { id: 'e1', source: 'trigger', target: 'set', sourceHandle: 'main' },
    { id: 'e2', source: 'set', target: 'code', sourceHandle: 'main' },
    { id: 'e3', source: 'code', target: 'branch', sourceHandle: 'main' },
    { id: 'e4', source: 'branch', target: 'big', sourceHandle: 'true' },
  ],
  settings: { timezone: 'UTC', saveExecutionData: true, maxExecutionTimeMs: 300_000 },
} satisfies Prisma.InputJsonValue;

async function main(): Promise<void> {
  const membership = await prisma.orgMember.findFirst({ orderBy: { joinedAt: 'asc' } });
  if (!membership) {
    logger.error('No org/user found. Run `pnpm db:seed` first.');
    process.exit(1);
  }

  const workflow = await prisma.workflow.create({
    data: {
      orgId: membership.orgId,
      creatorId: membership.userId,
      name: `DAG executor test ${new Date().toISOString()}`,
      tags: ['test'],
    },
  });
  const version = await prisma.workflowVersion.create({
    data: { workflowId: workflow.id, version: 1, definition: TEST_DEFINITION, createdById: membership.userId },
  });
  await prisma.workflow.update({ where: { id: workflow.id }, data: { activeVersionId: version.id } });

  const execution = await prisma.execution.create({
    data: {
      orgId: membership.orgId,
      workflowId: workflow.id,
      versionId: version.id,
      triggeredBy: 'MANUAL',
      status: 'PENDING',
      mode: 'TEST',
      inputData: { source: 'enqueue-test' },
    },
  });

  logger.info({ executionId: execution.id, workflowId: workflow.id }, 'Enqueuing test execution');
  await enqueueExecution({
    executionId: execution.id,
    workflowId: workflow.id,
    workflowVersionId: version.id,
    orgId: membership.orgId,
    inputData: { source: 'enqueue-test' },
    mode: 'test',
  });

  for (let attempt = 0; attempt < 30; attempt += 1) {
    await new Promise((resolve) => setTimeout(resolve, 1000));
    const result = await prisma.execution.findUnique({
      where: { id: execution.id },
      include: { nodeRuns: { orderBy: { startedAt: 'asc' } } },
    });
    if (result && (result.status === 'SUCCESS' || result.status === 'ERROR')) {
      console.log('\n================ EXECUTION RESULT ================');
      console.log(
        JSON.stringify(
          {
            executionId: result.id,
            status: result.status,
            durationMs: result.durationMs,
            error: result.errorMessage,
            output: result.outputData,
            nodeRuns: result.nodeRuns.map((n) => ({
              node: n.nodeName,
              type: n.nodeType,
              status: n.status,
              durationMs: n.durationMs,
              output: n.outputData,
            })),
          },
          null,
          2,
        ),
      );
      console.log('==================================================\n');
      await prisma.$disconnect();
      process.exit(result.status === 'SUCCESS' ? 0 : 2);
    }
  }

  logger.error('Timed out waiting for execution to finish (is the worker running?).');
  await prisma.$disconnect();
  process.exit(1);
}

void main().catch(async (error) => {
  logger.error(error);
  await prisma.$disconnect();
  process.exit(1);
});
