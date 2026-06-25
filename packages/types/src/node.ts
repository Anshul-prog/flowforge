import { z } from 'zod';

/**
 * Contracts for the node SDK. The serializable pieces (ports, properties,
 * categories) use Zod so they can be validated and shipped to the frontend /
 * AI builder. The runtime pieces (execution context, the `execute` function)
 * are plain interfaces because they contain non-serializable values.
 */

export const NodeCategorySchema = z.enum([
  'trigger',
  'action',
  'logic',
  'transform',
  'ai',
  'communication',
  'data',
  'flow',
]);
export type NodeCategory = z.infer<typeof NodeCategorySchema>;

/** Credential auth schemes a node may require. */
export const CredentialTypeSchema = z.enum([
  'oauth2',
  'apiKey',
  'basicAuth',
  'bearerToken',
  'custom',
]);
export type CredentialType = z.infer<typeof CredentialTypeSchema>;

/** A connection point on a node. "main" is the default data port. */
export const NodePortSchema = z.object({
  id: z.string(),
  label: z.string(),
});
export type NodePort = z.infer<typeof NodePortSchema>;

export const NodePropertyTypeSchema = z.enum([
  'string',
  'number',
  'boolean',
  'select',
  'multiselect',
  'json',
  'code',
  'expression',
  'credential',
]);
export type NodePropertyType = z.infer<typeof NodePropertyTypeSchema>;

export const NodePropertyOptionSchema = z.object({
  label: z.string(),
  value: z.string(),
});
export type NodePropertyOption = z.infer<typeof NodePropertyOptionSchema>;

/** A single configurable field rendered in the node config sidebar. */
export const NodePropertySchema = z.object({
  name: z.string(),
  displayName: z.string(),
  type: NodePropertyTypeSchema,
  required: z.boolean().default(false),
  default: z.unknown().optional(),
  placeholder: z.string().optional(),
  description: z.string().optional(),
  options: z.array(NodePropertyOptionSchema).optional(),
});
export type NodeProperty = z.infer<typeof NodePropertySchema>;

/** A single unit of data flowing between nodes. */
export interface NodeDataItem {
  json: Record<string, unknown>;
  binary?: Record<string, unknown>;
}

/**
 * n8n-style item: data between nodes is always an array of these. A node that
 * emits N items hands all N to the next node as its input array. Alias of
 * {@link NodeDataItem} — use whichever name reads better at the call site.
 */
export type WorkflowItem = NodeDataItem;

/** Output of a node execution, keyed by output port id ("main", "true", ...). */
export interface NodeOutput {
  main: NodeDataItem[];
  [port: string]: NodeDataItem[];
}

export type NodeLogLevel = 'debug' | 'info' | 'warn' | 'error';

/**
 * Everything a node's `execute` function receives at runtime. Credentials are
 * decrypted by the worker before they reach the node.
 */
export interface NodeExecutionContext {
  nodeId: string;
  nodeName: string;
  nodeType: string;
  config: Record<string, unknown>;
  /** Items produced by upstream nodes (already merged for this node). */
  input: NodeDataItem[];
  /** Decrypted credential payload, if the node uses one. */
  credentials?: Record<string, unknown>;
  workflowId: string;
  executionId: string;
  orgId: string;
  /** Abort signal honored by long-running nodes (timeout / cancellation). */
  signal?: AbortSignal;
  log: (level: NodeLogLevel, message: string, meta?: Record<string, unknown>) => void;
}

/** The full definition of a node type, including its runtime behavior. */
export interface NodeDefinition {
  type: string;
  displayName: string;
  description: string;
  /** Lucide icon name. */
  icon: string;
  /** Hex color for canvas display. */
  color: string;
  category: NodeCategory;
  credentials?: CredentialType[];
  inputs: NodePort[];
  outputs: NodePort[];
  properties: NodeProperty[];
  execute: (context: NodeExecutionContext) => Promise<NodeOutput>;
}

/**
 * The JSON-safe view of a node definition (no `execute`). This is what the
 * `/nodes` API endpoint, the canvas node picker, and the AI builder consume.
 */
export type SerializableNodeDefinition = Omit<NodeDefinition, 'execute'>;
