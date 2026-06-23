import { ConflictException, Injectable, type MessageEvent, NotFoundException } from '@nestjs/common';
import { type ExecutionStatus, Prisma } from '@flowforge/db';
import { ApiErrorCode, EXECUTION_CHANNEL_PREFIX, type ExecutionUpdateEvent } from '@flowforge/types';
import { enqueueExecution } from '@flowforge/queue';
import IORedis from 'ioredis';
import { Observable } from 'rxjs';
import { PrismaService } from '../prisma/prisma.service';
import { paginated } from '../common/pagination';

interface ListFilters {
  workflowId?: string;
  status?: string;
  from?: string;
  to?: string;
  limit?: number;
}

const TERMINAL: ExecutionStatus[] = ['SUCCESS', 'ERROR', 'CANCELLED'];

/** Triggers executions (enqueue to BullMQ) and reads execution history / node runs. */
@Injectable()
export class ExecutionsService {
  constructor(private readonly prisma: PrismaService) {}

  /** Creates a PENDING execution for a workflow's active version and enqueues it. */
  async trigger(
    orgId: string,
    userId: string,
    workflowId: string,
    inputData: Record<string, unknown>,
    mode: 'TEST' | 'MANUAL' = 'TEST',
  ) {
    const workflow = await this.prisma.workflow.findFirst({
      where: { id: workflowId, orgId, deletedAt: null },
    });
    if (!workflow) {
      throw new NotFoundException({ code: ApiErrorCode.NOT_FOUND, message: 'Workflow not found.' });
    }
    if (!workflow.activeVersionId) {
      throw new ConflictException({
        code: ApiErrorCode.CONFLICT,
        message: 'Workflow has no active version to execute.',
      });
    }
    const execution = await this.prisma.execution.create({
      data: {
        orgId,
        workflowId,
        versionId: workflow.activeVersionId,
        triggeredBy: 'MANUAL',
        status: 'PENDING',
        mode,
        inputData: inputData as Prisma.InputJsonValue,
        metadata: { triggeredByUserId: userId },
      },
    });
    await enqueueExecution({
      executionId: execution.id,
      workflowId,
      workflowVersionId: workflow.activeVersionId,
      orgId,
      inputData,
      mode: mode === 'TEST' ? 'test' : 'production',
    });
    return { executionId: execution.id, status: execution.status };
  }

  async list(orgId: string, filters: ListFilters) {
    const where: Prisma.ExecutionWhereInput = {
      orgId,
      ...(filters.workflowId ? { workflowId: filters.workflowId } : {}),
      ...(filters.status ? { status: filters.status as ExecutionStatus } : {}),
      ...(filters.from || filters.to
        ? {
            createdAt: {
              ...(filters.from ? { gte: new Date(filters.from) } : {}),
              ...(filters.to ? { lte: new Date(filters.to) } : {}),
            },
          }
        : {}),
    };
    const limit = Math.min(Math.max(filters.limit ?? 50, 1), 200);
    const [items, total] = await Promise.all([
      this.prisma.execution.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: limit,
        select: {
          id: true,
          workflowId: true,
          status: true,
          mode: true,
          triggeredBy: true,
          startedAt: true,
          finishedAt: true,
          durationMs: true,
          errorMessage: true,
          createdAt: true,
        },
      }),
      this.prisma.execution.count({ where }),
    ]);
    return paginated(items, { page: 1, limit, total });
  }

  async get(orgId: string, id: string) {
    const execution = await this.prisma.execution.findFirst({
      where: { id, orgId },
      include: { nodeRuns: { orderBy: { startedAt: 'asc' } } },
    });
    if (!execution) {
      throw new NotFoundException({ code: ApiErrorCode.NOT_FOUND, message: 'Execution not found.' });
    }
    return execution;
  }

  async cancel(orgId: string, id: string) {
    const execution = await this.prisma.execution.findFirst({ where: { id, orgId } });
    if (!execution) {
      throw new NotFoundException({ code: ApiErrorCode.NOT_FOUND, message: 'Execution not found.' });
    }
    if (TERMINAL.includes(execution.status)) {
      throw new ConflictException({
        code: ApiErrorCode.CONFLICT,
        message: `Execution is already ${execution.status}.`,
      });
    }
    const updated = await this.prisma.execution.update({
      where: { id },
      data: { status: 'CANCELLED', finishedAt: new Date() },
    });
    return { id: updated.id, status: updated.status };
  }

  async retry(orgId: string, userId: string, id: string) {
    const original = await this.prisma.execution.findFirst({ where: { id, orgId } });
    if (!original) {
      throw new NotFoundException({ code: ApiErrorCode.NOT_FOUND, message: 'Execution not found.' });
    }
    const inputData = (original.inputData ?? {}) as Record<string, unknown>;
    const retried = await this.prisma.execution.create({
      data: {
        orgId,
        workflowId: original.workflowId,
        versionId: original.versionId,
        triggeredBy: original.triggeredBy,
        status: 'PENDING',
        mode: original.mode,
        inputData: inputData as Prisma.InputJsonValue,
        metadata: { retryOf: original.id, triggeredByUserId: userId },
      },
    });
    await enqueueExecution({
      executionId: retried.id,
      workflowId: original.workflowId,
      workflowVersionId: original.versionId,
      orgId,
      inputData,
      mode: original.mode === 'PRODUCTION' ? 'production' : 'test',
    });
    return { executionId: retried.id, status: retried.status, retryOf: original.id };
  }

  /**
   * Server-Sent Events stream of an execution's progress: an initial snapshot
   * (status + node runs) followed by live `execution-update` events from Redis,
   * completing when the execution reaches a terminal state.
   */
  streamLogs(orgId: string, id: string): Observable<MessageEvent> {
    return new Observable<MessageEvent>((subscriber) => {
      let redis: IORedis | undefined;
      let done = false;
      const finish = (): void => {
        if (!done) {
          done = true;
          subscriber.complete();
        }
        void redis?.quit().catch(() => undefined);
      };

      void (async () => {
        const execution = await this.prisma.execution.findFirst({
          where: { id, orgId },
          include: { nodeRuns: { orderBy: { startedAt: 'asc' } } },
        });
        if (!execution) {
          subscriber.error(new NotFoundException({ code: ApiErrorCode.NOT_FOUND, message: 'Execution not found.' }));
          return;
        }
        subscriber.next({ data: { type: 'snapshot', status: execution.status, nodeRuns: execution.nodeRuns } });
        if (TERMINAL.includes(execution.status)) {
          finish();
          return;
        }
        const url = process.env.REDIS_URL;
        if (!url) {
          finish();
          return;
        }
        redis = new IORedis(url, { maxRetriesPerRequest: null, enableReadyCheck: false });
        await redis.subscribe(`${EXECUTION_CHANNEL_PREFIX}${id}`);
        redis.on('message', (_channel, message) => {
          if (done) return;
          try {
            const event = JSON.parse(message) as ExecutionUpdateEvent;
            subscriber.next({ data: event });
            if (!event.nodeId && TERMINAL.includes(event.status)) {
              finish();
            }
          } catch {
            // ignore malformed messages
          }
        });
      })();

      return () => finish();
    });
  }
}
