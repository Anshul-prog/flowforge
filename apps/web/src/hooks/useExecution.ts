import { useEffect, useState } from 'react';
import type { Socket } from 'socket.io-client';
import type { ExecutionUpdateEvent } from '@flowforge/types';

/** Subscribes to live `execution-update` events and tracks per-node status for the canvas. */
export function useExecution(socket: Socket | null): {
  nodeStatuses: Record<string, string>;
  lastEvent: ExecutionUpdateEvent | null;
} {
  const [nodeStatuses, setNodeStatuses] = useState<Record<string, string>>({});
  const [lastEvent, setLastEvent] = useState<ExecutionUpdateEvent | null>(null);

  useEffect(() => {
    if (!socket) return;
    const handler = (event: ExecutionUpdateEvent): void => {
      setLastEvent(event);
      if (event.nodeId && event.nodeStatus) {
        setNodeStatuses((prev) => ({ ...prev, [event.nodeId as string]: event.nodeStatus as string }));
      }
    };
    socket.on('execution-update', handler);
    return () => {
      socket.off('execution-update', handler);
    };
  }, [socket]);

  return { nodeStatuses, lastEvent };
}
