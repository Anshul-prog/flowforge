import type { NodeCategory } from '@flowforge/types';

/** DataTransfer MIME used when dragging a node type from the picker onto the canvas. */
export const NODE_DND_MIME = 'application/flowforge-node';

export interface NodeDragPayload {
  type: string;
  label: string;
  category?: NodeCategory;
}
