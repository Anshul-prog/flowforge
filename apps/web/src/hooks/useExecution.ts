import { useCallback, useEffect, useState } from 'react';
import type { Socket } from 'socket.io-client';
import type { ExecutionUpdateEvent } from '@flowforge/types';

interface ExecutionFeed {
  /** nodeId -> latest status, for coloring canvas nodes live. */
  nodeStatuses: Record<string, string>;
  /** Most recent event (overall execution status changes included). */
  lastEvent: ExecutionUpdateEvent | null;
  /** Chronological event log (capped) for the execution drawer. */
  events: ExecutionUpdateEvent[];
  /** Clears state — call when kicking off a new run. */
  reset: () => void;
}

/** Subscribes to live `execution-update` events and tracks per-node status + a log. */
export function useExecution(socket: Socket | null): ExecutionFeed {
  const [nodeStatuses, setNodeStatuses] = useState<Record<string, string>>({});
  const [events, setEvents] = useState<ExecutionUpdateEvent[]>([]);
  const [lastEvent, setLastEvent] = useState<ExecutionUpdateEvent | null>(null);

  useEffect(() => {
    if (!socket) return;
    const handler = (event: ExecutionUpdateEvent): void => {
      setLastEvent(event);
      setEvents((prev) => [...prev.slice(-199), event]);
      if (event.nodeId && event.nodeStatus) {
        setNodeStatuses((prev) => ({ ...prev, [event.nodeId as string]: event.nodeStatus as string }));
      }
    };
    socket.on('execution-update', handler);
    return () => {
      socket.off('execution-update', handler);
    };
  }, [socket]);

  const reset = useCallback(() => {
    setNodeStatuses({});
    setEvents([]);
    setLastEvent(null);
  }, []);

  return { nodeStatuses, lastEvent, events, reset };
}
