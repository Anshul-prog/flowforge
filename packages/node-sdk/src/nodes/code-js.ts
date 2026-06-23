import type { NodeDataItem, NodeDefinition } from '@flowforge/types';
import { runUserCode } from './_sandbox';

const DEFAULT_TIMEOUT_MS = 30_000;
const MAX_TIMEOUT_MS = 300_000;

export const codeJs: NodeDefinition = {
  type: 'code-js',
  displayName: 'Code (JavaScript)',
  description: 'Runs custom JavaScript. Input items are available as $input.',
  icon: 'code',
  color: '#eab308',
  category: 'transform',
  inputs: [{ id: 'main', label: 'Main' }],
  outputs: [{ id: 'main', label: 'Main' }],
  properties: [
    { name: 'code', displayName: 'JavaScript', type: 'code', required: true, default: 'return $input;' },
    { name: 'timeoutMs', displayName: 'Timeout (ms)', type: 'number', required: false, default: 30_000 },
  ],
  execute: async (ctx) => {
    const code = String(ctx.config.code ?? 'return $input;');
    const timeout = Math.min(Number(ctx.config.timeoutMs ?? DEFAULT_TIMEOUT_MS), MAX_TIMEOUT_MS);
    const inputJson = ctx.input.map((item) => item.json);
    const result = runUserCode(code, inputJson, timeout, (message) => ctx.log('info', message));
    return { main: normalize(result) };
  },
};

function normalize(result: unknown): NodeDataItem[] {
  if (result === undefined || result === null) {
    return [{ json: {} }];
  }
  if (Array.isArray(result)) {
    return result.map((r) => ({ json: asRecord(r) }));
  }
  return [{ json: asRecord(result) }];
}

function asRecord(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === 'object'
    ? (value as Record<string, unknown>)
    : { value };
}
