import type { NodeDefinition } from '@flowforge/types';

/**
 * Runs Python code. Execution requires a sandboxed Python runtime on the host
 * (Pyodide / a subprocess pool); until that is provisioned the node places on
 * the canvas and returns a graceful message rather than failing the run.
 */
export const codePython: NodeDefinition = {
  type: 'code-python',
  displayName: 'Code (Python)',
  description: 'Runs custom Python. Input items are available as `items`.',
  icon: 'terminal',
  color: '#A855F7',
  category: 'transform',
  inputs: [{ id: 'main', label: 'Main' }],
  outputs: [{ id: 'main', label: 'Main' }],
  properties: [
    {
      name: 'code',
      displayName: 'Python',
      type: 'code',
      required: true,
      default: 'return items',
    },
    { name: 'timeoutMs', displayName: 'Timeout (ms)', type: 'number', required: false, default: 30_000 },
  ],
  execute: async () => ({
    main: [{ json: { status: 'coming_soon', message: 'Python runtime coming soon. Node placed successfully.' } }],
  }),
};
