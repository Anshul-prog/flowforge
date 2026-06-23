import { decryptJson, Prisma, prisma } from '@flowforge/db';
import { getNode } from '@flowforge/node-sdk';
import type {
  ExecutionUpdateEvent,
  FlowEdge,
  FlowNode,
  NodeDataItem,
  NodeExecutionContext,
  NodeOutput,
  WorkflowDefinition,
} from '@flowforge/types';
import { logger } from './logger';

const DEFAULT_NODE_TIMEOUT_MS = 30_000;
const MAX_NODE_TIMEOUT_MS = 300_000;

interface ExecuteParams {
  executionId: string;
  workflowId: string;
  orgId: string;
  definition: WorkflowDefinition;
  inputData: Record<string, unknown>;
  publish: (event: ExecutionUpdateEvent) => void;
}

interface ExecuteResult {
  outputData: Record<string, unknown>;
  nodeRunCount: number;
}

/**
 * Runs a workflow DAG: Kahn's-algorithm topological scheduling, executing each
 * "wave" of ready nodes in parallel. A node runs once all its upstream nodes
 * complete; its output is routed to downstream nodes by output port
 * (sourceHandle), so IF branches and dead branches are honored. Every node run
 * is persisted as a NodeExecution and streamed via the `publish` callback.
 * A node failure aborts the whole execution.
 */
export async function executeWorkflow(params: ExecuteParams): Promise<ExecuteResult> {
  const { executionId, workflowId, orgId, definition, inputData, publish } = params;
  const { nodes, edges } = definition;
  const nodeById = new Map<string, FlowNode>(nodes.map((n) => [n.id, n]));

  const indegree = new Map<string, number>(nodes.map((n) => [n.id, 0]));
  const outgoing = new Map<string, FlowEdge[]>();
  for (const edge of edges) {
    indegree.set(edge.target, (indegree.get(edge.target) ?? 0) + 1);
    const list = outgoing.get(edge.source) ?? [];
    list.push(edge);
    outgoing.set(edge.source, list);
  }
  const pending = new Map(indegree);
  const rootSet = new Set(nodes.filter((n) => (indegree.get(n.id) ?? 0) === 0).map((n) => n.id));

  const inputs = new Map<string, NodeDataItem[]>();
  const outputs = new Map<string, NodeOutput>();
  const skipped = new Set<string>();
  let nodeRunCount = 0;

  let ready = [...rootSet];
  for (const id of ready) {
    inputs.set(id, [{ json: inputData }]);
  }
  if (nodes.length > 0 && ready.length === 0) {
    throw new Error('Workflow has no entry node (the graph may contain a cycle).');
  }

  while (ready.length > 0) {
    const wave = ready;
    ready = [];
    await Promise.all(
      wave.map(async (id) => {
        if (await runNode(id)) {
          nodeRunCount += 1;
        }
      }),
    );
    for (const id of wave) {
      const output = outputs.get(id);
      for (const edge of outgoing.get(id) ?? []) {
        const port = edge.sourceHandle ?? 'main';
        const items = output?.[port] ?? [];
        const targetInput = inputs.get(edge.target) ?? [];
        targetInput.push(...items);
        inputs.set(edge.target, targetInput);
        const remaining = (pending.get(edge.target) ?? 0) - 1;
        pending.set(edge.target, remaining);
        if (remaining === 0) {
          ready.push(edge.target);
        }
      }
    }
  }

  const outputData: Record<string, unknown> = {};
  for (const node of nodes) {
    const isLeaf = !outgoing.get(node.id)?.length;
    if (isLeaf && !skipped.has(node.id) && outputs.has(node.id)) {
      outputData[node.id] = outputs.get(node.id)?.main ?? [];
    }
  }
  return { outputData, nodeRunCount };

  async function runNode(id: string): Promise<boolean> {
    const node = nodeById.get(id);
    if (!node) {
      return false;
    }
    const nodeInput = inputs.get(id) ?? [];
    const isRoot = rootSet.has(id);
    if (!isRoot && nodeInput.length === 0) {
      // Dead branch (e.g. the untaken side of an IF) — skip without running.
      skipped.add(id);
      outputs.set(id, { main: [] });
      return false;
    }

    const nodeName = (node.data.label as string | undefined) ?? node.type;
    const startedAt = new Date();
    publish({
      executionId,
      status: 'RUNNING',
      nodeId: id,
      nodeStatus: 'RUNNING',
      timestamp: startedAt.toISOString(),
    });

    const nodeDef = getNode(node.type);
    if (!nodeDef) {
      const message = `Unknown node type: ${node.type}`;
      await recordNodeRun(id, node.type, nodeName, 'ERROR', startedAt, nodeInput, undefined, message);
      publish({ executionId, status: 'RUNNING', nodeId: id, nodeStatus: 'ERROR', message, timestamp: new Date().toISOString() });
      throw new Error(message);
    }

    try {
      const credentials = await loadCredentials(node);
      const config = (node.data.config as Record<string, unknown> | undefined) ?? {};
      const timeoutMs = clampTimeout(Number(config.timeoutMs ?? DEFAULT_NODE_TIMEOUT_MS));
      const output = await runWithTimeout(
        (signal) => nodeDef.execute(buildContext(node, nodeInput, credentials, signal)),
        timeoutMs,
      );
      outputs.set(id, output);
      const finishedAt = new Date();
      await recordNodeRun(id, node.type, nodeName, 'SUCCESS', startedAt, nodeInput, output, undefined, finishedAt);
      publish({ executionId, status: 'RUNNING', nodeId: id, nodeStatus: 'SUCCESS', timestamp: finishedAt.toISOString() });
      return true;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      await recordNodeRun(id, node.type, nodeName, 'ERROR', startedAt, nodeInput, undefined, message);
      publish({ executionId, status: 'RUNNING', nodeId: id, nodeStatus: 'ERROR', message, timestamp: new Date().toISOString() });
      throw error instanceof Error ? error : new Error(message);
    }
  }

  function buildContext(
    node: FlowNode,
    input: NodeDataItem[],
    credentials: Record<string, unknown> | undefined,
    signal: AbortSignal,
  ): NodeExecutionContext {
    return {
      nodeId: node.id,
      nodeName: (node.data.label as string | undefined) ?? node.type,
      nodeType: node.type,
      config: (node.data.config as Record<string, unknown> | undefined) ?? {},
      input,
      credentials,
      workflowId,
      executionId,
      orgId,
      signal,
      log: (level, message, meta) => {
        const bindings = { nodeId: node.id, executionId, ...meta };
        if (level === 'error') logger.error(bindings, message);
        else if (level === 'warn') logger.warn(bindings, message);
        else if (level === 'debug') logger.debug(bindings, message);
        else logger.info(bindings, message);
      },
    };
  }

  async function loadCredentials(node: FlowNode): Promise<Record<string, unknown> | undefined> {
    const credentialId = node.data.credentialId as string | undefined;
    if (!credentialId) {
      return undefined;
    }
    const credential = await prisma.credential.findFirst({ where: { id: credentialId, orgId } });
    if (!credential) {
      throw new Error(`Credential ${credentialId} not found for this org.`);
    }
    return decryptJson<Record<string, unknown>>(credential.dataEnc);
  }

  async function recordNodeRun(
    nodeId: string,
    nodeType: string,
    nodeName: string,
    status: 'SUCCESS' | 'ERROR',
    startedAt: Date,
    input: NodeDataItem[],
    output?: NodeOutput,
    errorMessage?: string,
    finishedAt: Date = new Date(),
  ): Promise<void> {
    try {
      await prisma.nodeExecution.create({
        data: {
          executionId,
          nodeId,
          nodeName,
          nodeType,
          status,
          startedAt,
          finishedAt,
          durationMs: finishedAt.getTime() - startedAt.getTime(),
          inputData: input as unknown as Prisma.InputJsonValue,
          outputData: output ? (output as unknown as Prisma.InputJsonValue) : Prisma.JsonNull,
          errorMessage,
        },
      });
    } catch (error) {
      logger.error({ err: error, nodeId }, 'Failed to persist NodeExecution');
    }
  }
}

function clampTimeout(ms: number): number {
  if (!Number.isFinite(ms) || ms <= 0) {
    return DEFAULT_NODE_TIMEOUT_MS;
  }
  return Math.min(ms, MAX_NODE_TIMEOUT_MS);
}

/** Races a node's execution against a timeout, aborting via the AbortSignal it receives. */
function runWithTimeout<T>(fn: (signal: AbortSignal) => Promise<T>, ms: number): Promise<T> {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout>;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      controller.abort();
      reject(new Error(`Node execution timed out after ${ms}ms`));
    }, ms);
  });
  return Promise.race([fn(controller.signal), timeout]).finally(() => clearTimeout(timer));
}
