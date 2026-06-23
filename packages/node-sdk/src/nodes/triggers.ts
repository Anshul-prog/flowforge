import type { NodeDataItem, NodeDefinition } from '@flowforge/types';

const passthrough = (input: NodeDataItem[]): { main: NodeDataItem[] } => ({
  main: input.length ? input : [{ json: {} }],
});

export const webhookTrigger: NodeDefinition = {
  type: 'webhook-trigger',
  displayName: 'Webhook Trigger',
  description: 'Starts the workflow when an HTTP request hits its webhook URL.',
  icon: 'webhook',
  color: '#10b981',
  category: 'trigger',
  inputs: [],
  outputs: [{ id: 'main', label: 'Main' }],
  properties: [
    {
      name: 'path',
      displayName: 'Webhook Path',
      type: 'string',
      required: false,
      description: 'Unique path segment, e.g. "new-lead".',
    },
  ],
  execute: async (ctx) => passthrough(ctx.input),
};

export const cronTrigger: NodeDefinition = {
  type: 'cron-trigger',
  displayName: 'Cron Trigger',
  description: 'Fires on a schedule defined by a cron expression.',
  icon: 'clock',
  color: '#10b981',
  category: 'trigger',
  inputs: [],
  outputs: [{ id: 'main', label: 'Main' }],
  properties: [
    {
      name: 'cron',
      displayName: 'Cron Expression',
      type: 'string',
      required: true,
      default: '0 * * * *',
      placeholder: '0 9 * * 1-5',
    },
  ],
  execute: async (ctx) =>
    ctx.input.length ? { main: ctx.input } : { main: [{ json: { firedAt: new Date().toISOString() } }] },
};

export const manualTrigger: NodeDefinition = {
  type: 'manual-trigger',
  displayName: 'Manual Trigger',
  description: 'Started manually from the UI or API, with optional test data.',
  icon: 'play',
  color: '#10b981',
  category: 'trigger',
  inputs: [],
  outputs: [{ id: 'main', label: 'Main' }],
  properties: [],
  execute: async (ctx) => passthrough(ctx.input),
};
