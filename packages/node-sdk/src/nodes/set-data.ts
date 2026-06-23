import type { NodeDataItem, NodeDefinition } from '@flowforge/types';

interface FieldAssignment {
  name: string;
  value: unknown;
}

export const setData: NodeDefinition = {
  type: 'set-data',
  displayName: 'Set',
  description: 'Sets or overrides fields on each item.',
  icon: 'pencil',
  color: '#06b6d4',
  category: 'transform',
  inputs: [{ id: 'main', label: 'Main' }],
  outputs: [{ id: 'main', label: 'Main' }],
  properties: [
    {
      name: 'fields',
      displayName: 'Fields',
      type: 'json',
      required: false,
      description: 'Array of { name, value } assignments.',
    },
    { name: 'keepOnlySet', displayName: 'Keep Only Set Fields', type: 'boolean', required: false, default: false },
  ],
  execute: async (ctx) => {
    const fields = (ctx.config.fields as FieldAssignment[] | undefined) ?? [];
    const keepOnly = Boolean(ctx.config.keepOnlySet);
    const input = ctx.input.length ? ctx.input : [{ json: {} }];
    const out: NodeDataItem[] = input.map((item) => {
      const json: Record<string, unknown> = keepOnly ? {} : { ...item.json };
      for (const field of fields) {
        json[field.name] = field.value;
      }
      return { json };
    });
    return { main: out };
  },
};
