import type { NodeDataItem, NodeDefinition } from '@flowforge/types';
import { evalCondition } from './_sandbox';

export const ifCondition: NodeDefinition = {
  type: 'if-condition',
  displayName: 'IF',
  description: 'Routes items to the true or false branch based on an expression.',
  icon: 'git-branch',
  color: '#f59e0b',
  category: 'logic',
  inputs: [{ id: 'main', label: 'Main' }],
  outputs: [
    { id: 'true', label: 'True' },
    { id: 'false', label: 'False' },
  ],
  properties: [
    {
      name: 'expression',
      displayName: 'Condition',
      type: 'expression',
      required: true,
      placeholder: '$json.amount > 100',
    },
  ],
  execute: async (ctx) => {
    const expression = String(ctx.config.expression ?? 'true');
    const truthy: NodeDataItem[] = [];
    const falsy: NodeDataItem[] = [];
    for (const item of ctx.input) {
      (evalCondition(expression, item.json) ? truthy : falsy).push(item);
    }
    return { main: truthy, true: truthy, false: falsy };
  },
};

export const merge: NodeDefinition = {
  type: 'merge',
  displayName: 'Merge',
  description: 'Combines items arriving from multiple branches.',
  icon: 'git-merge',
  color: '#8b5cf6',
  category: 'flow',
  inputs: [{ id: 'main', label: 'Main' }],
  outputs: [{ id: 'main', label: 'Main' }],
  properties: [
    {
      name: 'mode',
      displayName: 'Mode',
      type: 'select',
      required: true,
      default: 'append',
      options: [
        { label: 'Append', value: 'append' },
        { label: 'Merge (combine fields)', value: 'merge' },
        { label: 'Zip (by index)', value: 'zip' },
      ],
    },
  ],
  execute: async (ctx) => {
    const mode = String(ctx.config.mode ?? 'append');
    if (mode === 'merge') {
      const combined = ctx.input.reduce<Record<string, unknown>>((acc, i) => ({ ...acc, ...i.json }), {});
      return { main: [{ json: combined }] };
    }
    // append (default). zip approximates to append here because the executor
    // flattens upstream branch grouping into a single input list.
    return { main: ctx.input };
  },
};
