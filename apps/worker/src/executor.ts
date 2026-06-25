import { decryptJson, Prisma, prisma } from '@flowforge/db';
import { buildExpressionContext, delayMsFromConfig, getNode, resolveNodeProperties } from '@flowforge/node-sdk';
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

/** Serialized DAG frontier, persisted to Redis when an execution pauses on a delay node. */
export interface Checkpoint {
  outputs: Record<string, NodeOutput>;
  pending: Record<string, number>;
  inputs: Record<string, NodeDataItem[]>;
  skipped: string[];
  ready: string[];
  resolvedDelays: string[];
}

interface ExecuteParams {
  executionId: string;
  workflowId: string;
  orgId: string;
  definition: WorkflowDefinition;
  inputData: Record<string, unknown>;
  publish: (event: ExecutionUpdateEvent) => void;
  checkpoint?: Checkpoint;
}

export type ExecuteResult =
  | { status: 'completed'; outputData: Record<string, unknown>; nodeRunCount: number }
  | { status: 'paused'; delayMs: number; checkpoint: Checkpoint; nodeRunCount: number };

/**
 * Runs a workflow DAG with Kahn's-algorithm wave scheduling (parallel per wave).
 * When a `delay` node becomes ready, the run pauses: its downstream is NOT
 * propagated, the frontier is serialized into a {@link Checkpoint}, and the
 * caller schedules a BullMQ delayed job. On resume the same function is called
 * with the checkpoint; the delay nodes are then treated as resolved pass-throughs.
 */
export async function executeWorkflow(params: ExecuteParams): Promise<ExecuteResult> {
  const { executionId, workflowId, orgId, definition, inputData, publish, checkpoint } = params;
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
  const rootSet = new Set(nodes.filter((n) => (indegree.get(n.id) ?? 0) === 0).map((n) => n.id));

  const outputs = new Map<string, NodeOutput>();
  const inputs = new Map<string, NodeDataItem[]>();
  const skipped = new Set<string>();
  const resolvedDelays = new Set<string>();
  let pending: Map<string, number>;
  let ready: string[];
  let nodeRunCount = 0;

  if (checkpoint) {
    for (const [k, v] of Object.entries(checkpoint.outputs)) outputs.set(k, v);
    for (const [k, v] of Object.entries(checkpoint.inputs)) inputs.set(k, v);
    for (const s of checkpoint.skipped) skipped.add(s);
    for (const d of checkpoint.resolvedDelays) resolvedDelays.add(d);
    pending = new Map(Object.entries(checkpoint.pending));
    ready = [...checkpoint.ready];
  } else {
    pending = new Map(indegree);
    ready = [...rootSet];
    for (const id of ready) inputs.set(id, [{ json: inputData }]);
    if (nodes.length > 0 && ready.length === 0) {
      throw new Error('Workflow has no entry node (the graph may contain a cycle).');
    }
  }

  const heldDelays: { id: string; delayMs: number }[] = [];

  while (ready.length > 0) {
    const wave = ready;
    ready = [];
    const runnable: string[] = [];
    for (const id of wave) {
      const node = nodeById.get(id);
      if (node?.type === 'delay' && !resolvedDelays.has(id)) {
        const delayMs = delayMsFromConfig((node.data.config as Record<string, unknown> | undefined) ?? {});
        if (delayMs > 0) {
          heldDelays.push({ id, delayMs });
          publish({ executionId, status: 'RUNNING', nodeId: id, nodeStatus: 'WAITING', timestamp: new Date().toISOString() });
          continue; // do not run or propagate — resumes after the delayed job fires
        }
      }
      runnable.push(id);
    }
    await Promise.all(
      runnable.map(async (id) => {
        if (await runNode(id)) {
          nodeRunCount += 1;
        }
      }),
    );
    for (const id of runnable) {
      propagate(id);
    }
  }

  if (heldDelays.length > 0) {
    for (const { id } of heldDelays) {
      resolvedDelays.add(id);
    }
    return {
      status: 'paused',
      delayMs: Math.max(...heldDelays.map((d) => d.delayMs)),
      nodeRunCount,
      checkpoint: {
        outputs: Object.fromEntries(outputs),
        pending: Object.fromEntries(pending),
        inputs: Object.fromEntries(inputs),
        skipped: [...skipped],
        ready: heldDelays.map((d) => d.id),
        resolvedDelays: [...resolvedDelays],
      },
    };
  }

  const outputData: Record<string, unknown> = {};
  for (const node of nodes) {
    const isLeaf = !outgoing.get(node.id)?.length;
    if (isLeaf && !skipped.has(node.id) && outputs.has(node.id)) {
      outputData[node.id] = outputs.get(node.id)?.main ?? [];
    }
  }
  return { status: 'completed', outputData, nodeRunCount };

  function propagate(id: string): void {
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

  async function runNode(id: string): Promise<boolean> {
    const node = nodeById.get(id);
    if (!node) {
      return false;
    }
    const nodeInput = inputs.get(id) ?? [];
    if (!rootSet.has(id) && nodeInput.length === 0) {
      skipped.add(id);
      outputs.set(id, { main: [] });
      return false;
    }

    const nodeName = (node.data.label as string | undefined) ?? node.type;
    const startedAt = new Date();
    publish({ executionId, status: 'RUNNING', nodeId: id, nodeStatus: 'RUNNING', timestamp: startedAt.toISOString() });

    const nodeDef = getNode(node.type);
    if (!nodeDef) {
      const message = `Unknown node type: ${node.type}`;
      await recordNodeRun(id, node.type, nodeName, 'ERROR', startedAt, nodeInput, undefined, message);
      publish({ executionId, status: 'RUNNING', nodeId: id, nodeStatus: 'ERROR', message, timestamp: new Date().toISOString() });
      throw new Error(message);
    }

    try {
      const credentials = await loadCredentials(node);
      const rawConfig = (node.data.config as Record<string, unknown> | undefined) ?? {};
      // Resolve {{ }} expressions against the live execution context before the
      // node runs. $json is the first incoming item; $node reaches any named
      // upstream node's output.
      const exprContext = buildExpressionContext({
        items: nodeInput,
        nodeOutputs: collectNodeOutputs(),
        env: process.env,
      });
      const config = resolveNodeProperties(rawConfig, exprContext);
      const timeoutMs = clampTimeout(Number(config.timeoutMs ?? DEFAULT_NODE_TIMEOUT_MS));
      const output = await runWithTimeout(
        (signal) => nodeDef.execute(buildContext(node, nodeInput, config, credentials, signal)),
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

  /** Outputs of already-completed nodes, keyed by node name *and* id, for `$node` lookups. */
  function collectNodeOutputs(): Record<string, NodeDataItem[]> {
    const map: Record<string, NodeDataItem[]> = {};
    for (const [nid, out] of outputs) {
      const items = out.main ?? [];
      map[nid] = items;
      const name = nodeById.get(nid)?.data.label as string | undefined;
      if (name) map[name] = items;
    }
    return map;
  }

  function buildContext(
    node: FlowNode,
    input: NodeDataItem[],
    config: Record<string, unknown>,
    credentials: Record<string, unknown> | undefined,
    signal: AbortSignal,
  ): NodeExecutionContext {
    return {
      nodeId: node.id,
      nodeName: (node.data.label as string | undefined) ?? node.type,
      nodeType: node.type,
      config,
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
