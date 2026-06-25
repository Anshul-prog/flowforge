import type { NodeDataItem, NodeDefinition } from '@flowforge/types';

function getPath(obj: Record<string, unknown>, path: string): unknown {
  return path.split('.').reduce<unknown>((acc, key) => {
    if (acc && typeof acc === 'object') return (acc as Record<string, unknown>)[key];
    return undefined;
  }, obj);
}

export const editFields: NodeDefinition = {
  type: 'edit-fields',
  displayName: 'Edit Fields',
  description: 'Renames, adds, or removes specific fields on each item.',
  icon: 'pen-tool',
  color: '#EC4899',
  category: 'transform',
  inputs: [{ id: 'main', label: 'Main' }],
  outputs: [{ id: 'main', label: 'Main' }],
  properties: [
    {
      name: 'set',
      displayName: 'Set Fields (JSON)',
      type: 'json',
      required: false,
      description: 'Object of { fieldName: value } pairs to add or overwrite.',
    },
    {
      name: 'rename',
      displayName: 'Rename (JSON)',
      type: 'json',
      required: false,
      description: 'Object of { oldName: newName } pairs.',
    },
    {
      name: 'remove',
      displayName: 'Remove Fields (comma-separated)',
      type: 'string',
      required: false,
      placeholder: 'tempField, internalId',
    },
  ],
  execute: async (ctx) => {
    const setFields = (ctx.config.set as Record<string, unknown> | undefined) ?? {};
    const renames = (ctx.config.rename as Record<string, string> | undefined) ?? {};
    const removes = String(ctx.config.remove ?? '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const out: NodeDataItem[] = ctx.input.map((item) => {
      const json: Record<string, unknown> = { ...item.json };
      for (const [oldName, newName] of Object.entries(renames)) {
        if (oldName in json) {
          json[newName] = json[oldName];
          delete json[oldName];
        }
      }
      for (const [k, v] of Object.entries(setFields)) json[k] = v;
      for (const field of removes) delete json[field];
      return { json };
    });
    return { main: out };
  },
};

export const aggregate: NodeDefinition = {
  type: 'aggregate',
  displayName: 'Aggregate',
  description: 'Combines all items into a single item (like GROUP BY with no key).',
  icon: 'calculator',
  color: '#EC4899',
  category: 'transform',
  inputs: [{ id: 'main', label: 'Main' }],
  outputs: [{ id: 'main', label: 'Main' }],
  properties: [
    {
      name: 'field',
      displayName: 'Field to Aggregate',
      type: 'string',
      required: false,
      description: 'Leave empty to collect whole items into an array.',
    },
    { name: 'outputField', displayName: 'Output Field Name', type: 'string', required: false, default: 'data' },
  ],
  execute: async (ctx) => {
    const field = ctx.config.field ? String(ctx.config.field) : '';
    const outputField = String(ctx.config.outputField ?? 'data');
    const collected = field
      ? ctx.input.map((i) => getPath(i.json, field))
      : ctx.input.map((i) => i.json);
    return { main: [{ json: { [outputField]: collected, count: collected.length } }] };
  },
};

export const splitOut: NodeDefinition = {
  type: 'split-out',
  displayName: 'Split Out',
  description: 'Splits one item containing an array field into multiple items.',
  icon: 'git-fork',
  color: '#EC4899',
  category: 'transform',
  inputs: [{ id: 'main', label: 'Main' }],
  outputs: [{ id: 'main', label: 'Main' }],
  properties: [
    { name: 'field', displayName: 'Array Field', type: 'string', required: true, placeholder: 'items' },
    { name: 'keepOtherFields', displayName: 'Keep Other Fields', type: 'boolean', required: false, default: false },
  ],
  execute: async (ctx) => {
    const field = String(ctx.config.field ?? '');
    const keepOther = Boolean(ctx.config.keepOtherFields);
    const out: NodeDataItem[] = [];
    for (const item of ctx.input) {
      const value = getPath(item.json, field);
      const arr = Array.isArray(value) ? value : [value];
      for (const element of arr) {
        const base = keepOther ? { ...item.json } : {};
        if (element && typeof element === 'object' && !Array.isArray(element)) {
          out.push({ json: { ...base, ...(element as Record<string, unknown>) } });
        } else {
          out.push({ json: { ...base, [field]: element } });
        }
      }
    }
    return { main: out };
  },
};

export const sortNode: NodeDefinition = {
  type: 'sort',
  displayName: 'Sort',
  description: 'Sorts items by a field value.',
  icon: 'arrow-up-down',
  color: '#EC4899',
  category: 'transform',
  inputs: [{ id: 'main', label: 'Main' }],
  outputs: [{ id: 'main', label: 'Main' }],
  properties: [
    { name: 'field', displayName: 'Sort By Field', type: 'string', required: true },
    {
      name: 'order',
      displayName: 'Order',
      type: 'select',
      required: false,
      default: 'asc',
      options: [
        { label: 'Ascending', value: 'asc' },
        { label: 'Descending', value: 'desc' },
      ],
    },
  ],
  execute: async (ctx) => {
    const field = String(ctx.config.field ?? '');
    const dir = ctx.config.order === 'desc' ? -1 : 1;
    const sorted = [...ctx.input].sort((a, b) => {
      const av = getPath(a.json, field);
      const bv = getPath(b.json, field);
      if (av == null && bv == null) return 0;
      if (av == null) return -dir;
      if (bv == null) return dir;
      if (typeof av === 'number' && typeof bv === 'number') return (av - bv) * dir;
      return String(av).localeCompare(String(bv)) * dir;
    });
    return { main: sorted };
  },
};

export const removeDuplicates: NodeDefinition = {
  type: 'remove-duplicates',
  displayName: 'Remove Duplicates',
  description: 'Removes duplicate items by a key field.',
  icon: 'layers',
  color: '#EC4899',
  category: 'transform',
  inputs: [{ id: 'main', label: 'Main' }],
  outputs: [{ id: 'main', label: 'Main' }],
  properties: [
    {
      name: 'field',
      displayName: 'Key Field',
      type: 'string',
      required: false,
      description: 'Leave empty to dedupe by the entire item.',
    },
  ],
  execute: async (ctx) => {
    const field = ctx.config.field ? String(ctx.config.field) : '';
    const seen = new Set<string>();
    const out: NodeDataItem[] = [];
    for (const item of ctx.input) {
      const key = field ? JSON.stringify(getPath(item.json, field)) : JSON.stringify(item.json);
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(item);
    }
    return { main: out };
  },
};

export const summarize: NodeDefinition = {
  type: 'summarize',
  displayName: 'Summarize',
  description: 'Pivot-table style aggregation (sum, count, avg) grouped by a field.',
  icon: 'calculator',
  color: '#EC4899',
  category: 'transform',
  inputs: [{ id: 'main', label: 'Main' }],
  outputs: [{ id: 'main', label: 'Main' }],
  properties: [
    { name: 'groupBy', displayName: 'Group By Field', type: 'string', required: false },
    { name: 'valueField', displayName: 'Value Field', type: 'string', required: false },
    {
      name: 'operation',
      displayName: 'Operation',
      type: 'select',
      required: true,
      default: 'count',
      options: [
        { label: 'Count', value: 'count' },
        { label: 'Sum', value: 'sum' },
        { label: 'Average', value: 'avg' },
        { label: 'Min', value: 'min' },
        { label: 'Max', value: 'max' },
      ],
    },
  ],
  execute: async (ctx) => {
    const groupBy = ctx.config.groupBy ? String(ctx.config.groupBy) : '';
    const valueField = ctx.config.valueField ? String(ctx.config.valueField) : '';
    const op = String(ctx.config.operation ?? 'count');
    const groups = new Map<string, number[]>();
    for (const item of ctx.input) {
      const key = groupBy ? String(getPath(item.json, groupBy) ?? 'null') : 'all';
      const num = valueField ? Number(getPath(item.json, valueField) ?? 0) : 0;
      const bucket = groups.get(key) ?? [];
      bucket.push(num);
      groups.set(key, bucket);
    }
    const out: NodeDataItem[] = [];
    for (const [key, values] of groups) {
      let result: number;
      switch (op) {
        case 'sum': result = values.reduce((a, b) => a + b, 0); break;
        case 'avg': result = values.reduce((a, b) => a + b, 0) / (values.length || 1); break;
        case 'min': result = Math.min(...values); break;
        case 'max': result = Math.max(...values); break;
        default: result = values.length; break;
      }
      out.push({ json: { group: key, operation: op, value: result, count: values.length } });
    }
    return { main: out };
  },
};
