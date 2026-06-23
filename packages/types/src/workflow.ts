import { z } from 'zod';

/**
 * The serializable workflow definition (DAG) stored in
 * `WorkflowVersion.definition`. This is the single source of truth for what a
 * workflow does and is what the canvas, executor, and AI builder all exchange.
 */

export const NodePositionSchema = z.object({
  x: z.number(),
  y: z.number(),
});
export type NodePosition = z.infer<typeof NodePositionSchema>;

export const FlowNodeSchema = z
  .object({
    /** Stable per-workflow node id (e.g. a nanoid), referenced by edges. */
    id: z.string().min(1),
    /** Node type identifier, e.g. "http-request" — maps to a NodeDefinition. */
    type: z.string().min(1),
    position: NodePositionSchema,
    data: z
      .object({
        label: z.string().optional(),
        /** User-configured values for the node's declared properties. */
        config: z.record(z.unknown()).default({}),
        /** Optional reference to a stored Credential. */
        credentialId: z.string().optional(),
        notes: z.string().optional(),
      })
      .passthrough(),
  })
  .strip();
export type FlowNode = z.infer<typeof FlowNodeSchema>;

export const FlowEdgeSchema = z.object({
  id: z.string().min(1),
  source: z.string().min(1),
  target: z.string().min(1),
  /** Output port on the source node ("main", "true", "false", ...). */
  sourceHandle: z.string().nullish(),
  /** Input port on the target node. */
  targetHandle: z.string().nullish(),
  label: z.string().optional(),
});
export type FlowEdge = z.infer<typeof FlowEdgeSchema>;

export const WorkflowSettingsSchema = z.object({
  timezone: z.string().default('UTC'),
  saveExecutionData: z.boolean().default(true),
  maxExecutionTimeMs: z.number().int().positive().default(300_000),
  errorWorkflowId: z.string().optional(),
});
export type WorkflowSettings = z.infer<typeof WorkflowSettingsSchema>;

export const WorkflowDefinitionSchema = z.object({
  nodes: z.array(FlowNodeSchema),
  edges: z.array(FlowEdgeSchema),
  settings: WorkflowSettingsSchema.default({
    timezone: 'UTC',
    saveExecutionData: true,
    maxExecutionTimeMs: 300_000,
  }),
});
export type WorkflowDefinition = z.infer<typeof WorkflowDefinitionSchema>;
