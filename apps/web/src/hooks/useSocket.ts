import { useEffect, useState } from 'react';
import { io, type Socket } from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL ?? 'http://localhost:3001';

/** Connects to the /collab namespace, auto-reconnects, and joins/leaves a workflow room. */
export function useSocket(workflowId?: string): Socket | null {
  const [socket, setSocket] = useState<Socket | null>(null);

  useEffect(() => {
    const instance = io(`${SOCKET_URL}/collab`, {
      transports: ['websocket'],
      reconnection: true,
      reconnectionAttempts: Infinity,
      withCredentials: true,
    });
    setSocket(instance);
    if (workflowId) {
      instance.emit('join-workflow', { workflowId });
    }
    return () => {
      if (workflowId) {
        instance.emit('leave-workflow', { workflowId });
      }
      instance.disconnect();
      setSocket(null);
    };
  }, [workflowId]);

  return socket;
}
