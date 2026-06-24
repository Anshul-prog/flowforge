import type { NodeDefinition } from '@flowforge/types';

/**
 * Pauses the workflow for a set duration.
 *
 * The actual wait is handled by the worker's executor, which checkpoints state
 * and schedules a BullMQ *delayed job* (so long pauses don't tie up a worker).
 * This `execute` is only a pass-through fallback and does not itself wait.
 */
export const delay: NodeDefinition = {
  type: 'delay',
  displayName: 'Delay',
  description: 'Pauses the workflow for a set duration (resumed via a BullMQ delayed job).',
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
  execute: async (ctx) => ({ main: ctx.input.length ? ctx.input : [{ json: {} }] }),
};

/** Computes the delay duration in milliseconds from a delay node's config. */
export function delayMsFromConfig(config: Record<string, unknown>): number {
  const amount = Math.max(Number(config.amount ?? 0), 0);
  const unit = String(config.unit ?? 'seconds');
  const multiplier = unit === 'hours' ? 3_600_000 : unit === 'minutes' ? 60_000 : 1_000;
  return Math.round(amount * multiplier);
}
