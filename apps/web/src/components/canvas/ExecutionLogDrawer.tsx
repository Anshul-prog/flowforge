import { X } from 'lucide-react';
import type { ExecutionUpdateEvent } from '@flowforge/types';
import { statusStyle } from '../../lib/nodeMeta';
import { ExecutionStatusBadge } from '../executions/ExecutionStatusBadge';
import { Spinner } from '../ui/Spinner';

interface Props {
  status: string;
  events: ExecutionUpdateEvent[];
  executionId?: string;
  onOpenDetail?: () => void;
  onClose: () => void;
}

const LIVE = new Set(['RUNNING', 'PENDING', 'WAITING']);

/** Bottom strip showing live node-by-node execution progress (from the Socket.io feed). */
export function ExecutionLogDrawer({ status, events, onOpenDetail, onClose }: Props) {
  const running = LIVE.has(status);
  return (
    <div className="animate-slideUp absolute inset-x-0 bottom-0 z-20 flex h-[220px] flex-col border-t border-line bg-panel shadow-[0_-8px_40px_rgba(0,0,0,0.5)]">
      <div className="flex items-center gap-3 border-b border-line px-5 py-3">
        <span className="text-sm font-semibold">Execution</span>
        {running ? <Spinner size={13} className="text-brand" /> : <ExecutionStatusBadge status={status} />}
        <div className="flex-1" />
        {onOpenDetail && (
          <button onClick={onOpenDetail} className="text-xs text-brand transition-colors hover:text-brand-400">
            Open detail →
          </button>
        )}
        <button onClick={onClose} className="text-faint transition-colors hover:text-fg" aria-label="Close">
          <X size={16} />
        </button>
      </div>
      <div className="flex-1 overflow-auto px-5 py-3 font-mono text-[12px] leading-relaxed">
        {events.length === 0 ? (
          <div className="text-faint">Waiting for the worker to pick up the job…</div>
        ) : (
          events.map((e, i) => {
            const s = statusStyle(e.nodeStatus ?? e.status);
            return (
              <div key={i} className="flex items-center gap-2 py-0.5">
                <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: s.color }} />
                <span className="text-faint">{new Date(e.timestamp).toLocaleTimeString('en-GB')}</span>
                <span style={{ color: s.color }}>{(e.nodeStatus ?? e.status).toLowerCase()}</span>
                <span className="truncate text-muted">{e.nodeId ? `· ${e.nodeId}` : ''} {e.message ?? ''}</span>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
