import type { NodeDefinition } from '@flowforge/types';

// In-process delays are capped; longer pauses should be implemented via BullMQ
// delayed-job continuation (a future enhancement to the executor).
const MAX_INPROCESS_MS = 60_000;

export const delay: NodeDefinition = {
  type: 'delay',
  displayName: 'Delay',
  description: 'Pauses the workflow for a set duration.',
  icon: 'timer',
  color: '#64748b',
  category: 'flow',
  inputs: [{ id: 'main', label: 'Main' }],
  outputs: [{ id: 'main', label: 'Main' }],
  properties: [
    { name: 'amount', displayName: 'Amount', type: 'number', required: true, default: 1 },
    {
      name: 'unit',
      displayName: 'Unit',
      type: 'select',
      required: true,
      default: 'seconds',
      options: [
        { label: 'Seconds', value: 'seconds' },
        { label: 'Minutes', value: 'minutes' },
        { label: 'Hours', value: 'hours' },
      ],
    },
  ],
  execute: async (ctx) => {
    const amount = Math.max(Number(ctx.config.amount ?? 1), 0);
    const unit = String(ctx.config.unit ?? 'seconds');
    const multiplier = unit === 'hours' ? 3_600_000 : unit === 'minutes' ? 60_000 : 1_000;
    const ms = Math.min(amount * multiplier, MAX_INPROCESS_MS);
    await new Promise<void>((resolve) => setTimeout(resolve, ms));
    return { main: ctx.input.length ? ctx.input : [{ json: {} }] };
  },
};
