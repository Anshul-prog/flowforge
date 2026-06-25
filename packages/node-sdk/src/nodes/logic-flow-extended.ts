import type { NodeDefinition, NodeOutput } from '@flowforge/types';
import { evalCondition } from './_sandbox';

const comingSoon = async () => ({
  main: [{ json: { status: 'coming_soon', message: 'Full integration coming soon. Node placed successfully.' } }],
});

export const switchNode: NodeDefinition = {
  type: 'switch',
  displayName: 'Switch',
  description: 'Routes items to one of several branches based on a value.',
  icon: 'git-branch',
  color: '#F59E0B',
  category: 'logic',
  inputs: [{ id: 'main', label: 'Main' }],
  outputs: [
    { id: 'main', label: 'Default' },
    { id: '0', label: 'Branch 0' },
    { id: '1', label: 'Branch 1' },
    { id: '2', label: 'Branch 2' },
    { id: '3', label: 'Branch 3' },
  ],
  properties: [
    {
      name: 'field',
      displayName: 'Value (expression)',
      type: 'expression',
      required: true,
      placeholder: '$json.type',
      description: 'Expression resolved per item; its value is matched against the rules below.',
    },
    {
      name: 'rules',
      displayName: 'Rules (JSON)',
      type: 'json',
      required: false,
      description: 'Array of { value, output } — output is a branch index 0–3.',
    },
  ],
  execute: async (ctx) => {
    const expr = String(ctx.config.field ?? '');
    const rules = (ctx.config.rules as { value: unknown; output: number }[] | undefined) ?? [];
    const out: NodeOutput = { main: [], '0': [], '1': [], '2': [], '3': [] };
    for (const item of ctx.input) {
      let matched = false;
      for (const rule of rules) {
        if (evalCondition(`${expr} == ${JSON.stringify(rule.value)}`, item.json)) {
          (out[String(rule.output)] ??= []).push(item);
          matched = true;
          break;
        }
      }
      if (!matched) out.main.push(item);
    }
    return out;
  },
};

/**
 * In FlowForge's array data model every downstream node already executes over
 * *all* incoming items, so "loop over items" is the implicit default. This node
 * makes that boundary explicit: it forwards its items on the `loop` output (run
 * once per item by downstream nodes) and again on `done` for post-loop steps.
 * (True sub-graph re-execution per item would require executor cycle support.)
 */
export const loopOverItems: NodeDefinition = {
  type: 'loop-over-items',
  displayName: 'Loop Over Items',
  description: 'Forwards each incoming item to downstream nodes, then signals completion.',
  icon: 'repeat',
  color: '#F59E0B',
  category: 'flow',
  inputs: [{ id: 'main', label: 'Main' }],
  outputs: [
    { id: 'loop', label: 'Loop' },
    { id: 'done', label: 'Done' },
  ],
  properties: [],
  execute: async (ctx) => {
    const items = ctx.input.length ? ctx.input : [{ json: {} }];
    return { main: items, loop: items, done: items };
  },
};

/**
 * Splits incoming items into batches of `batchSize`, tagging each item with its
 * batch index so downstream IF/Filter nodes can process one batch at a time
 * (useful for respecting third-party rate limits).
 */
export const splitInBatches: NodeDefinition = {
  type: 'split-in-batches',
  displayName: 'Split In Batches',
  description: 'Groups items into batches of N, tagging each with its batch index.',
  icon: 'layers',
  color: '#F59E0B',
  category: 'flow',
  inputs: [{ id: 'main', label: 'Main' }],
  outputs: [{ id: 'main', label: 'Main' }],
  properties: [
    { name: 'batchSize', displayName: 'Batch Size', type: 'number', required: true, default: 10 },
  ],
  execute: async (ctx) => {
    const size = Math.max(1, Math.floor(Number(ctx.config.batchSize ?? 10)));
    const out = ctx.input.map((item, i) => ({
      json: { ...item.json, $batchIndex: Math.floor(i / size), $batchSize: size },
      ...(item.binary ? { binary: item.binary } : {}),
    }));
    return { main: out };
  },
};

export const waitNode: NodeDefinition = {
  type: 'wait',
  displayName: 'Wait',
  description: 'Pauses execution until a date/time or until a webhook is called.',
  icon: 'hourglass',
  color: '#F59E0B',
  category: 'flow',
  inputs: [{ id: 'main', label: 'Main' }],
  outputs: [{ id: 'main', label: 'Main' }],
  properties: [
    {
      name: 'mode',
      displayName: 'Resume When',
      type: 'select',
      required: true,
      default: 'timeInterval',
      options: [
        { label: 'After Time Interval', value: 'timeInterval' },
        { label: 'At Specified Time', value: 'specificTime' },
        { label: 'On Webhook Call', value: 'webhook' },
      ],
    },
    { name: 'amount', displayName: 'Amount', type: 'number', required: false, default: 1 },
    {
      name: 'unit',
      displayName: 'Unit',
      type: 'select',
      required: false,
      default: 'hours',
      options: [
        { label: 'Seconds', value: 'seconds' },
        { label: 'Minutes', value: 'minutes' },
        { label: 'Hours', value: 'hours' },
        { label: 'Days', value: 'days' },
      ],
    },
    { name: 'dateTime', displayName: 'Date/Time (ISO)', type: 'string', required: false },
  ],
  execute: comingSoon,
};

export const stopAndError: NodeDefinition = {
  type: 'stop-and-error',
  displayName: 'Stop and Error',
  description: 'Intentionally fails the workflow with a custom message.',
  icon: 'octagon',
  color: '#EF4444',
  category: 'flow',
  inputs: [{ id: 'main', label: 'Main' }],
  outputs: [],
  properties: [
    { name: 'message', displayName: 'Error Message', type: 'string', required: true, default: 'Workflow stopped intentionally.' },
  ],
  execute: async (ctx) => {
    throw new Error(String(ctx.config.message ?? 'Workflow stopped intentionally.'));
  },
};

export const executeWorkflow: NodeDefinition = {
  type: 'execute-workflow',
  displayName: 'Execute Workflow',
  description: 'Calls another FlowForge workflow as a sub-workflow.',
  icon: 'zap',
  color: '#F59E0B',
  category: 'flow',
  inputs: [{ id: 'main', label: 'Main' }],
  outputs: [{ id: 'main', label: 'Main' }],
  properties: [
    { name: 'workflowId', displayName: 'Workflow ID', type: 'string', required: true },
    { name: 'waitForCompletion', displayName: 'Wait for Completion', type: 'boolean', required: false, default: true },
  ],
  execute: comingSoon,
};

export const filterNode: NodeDefinition = {
  type: 'filter',
  displayName: 'Filter',
  description: 'Removes items that do not match a condition.',
  icon: 'filter',
  color: '#F59E0B',
  category: 'transform',
  inputs: [{ id: 'main', label: 'Main' }],
  outputs: [{ id: 'main', label: 'Main' }],
  properties: [
    {
      name: 'condition',
      displayName: 'Keep When',
      type: 'expression',
      required: true,
      placeholder: '$json.active === true',
    },
  ],
  execute: async (ctx) => {
    const condition = String(ctx.config.condition ?? 'true');
    const kept = ctx.input.filter((item) => evalCondition(condition, item.json));
    return { main: kept };
  },
};
