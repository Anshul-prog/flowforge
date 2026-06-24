import { useNavigate } from 'react-router-dom';
import type { ExecutionSummary } from '../../lib/api';
import { formatDuration, timeAgo } from '../../lib/format';
import { statusStyle } from '../../lib/nodeMeta';
import { Skeleton } from '../ui/Skeleton';

interface Props {
  executions: ExecutionSummary[];
  loading: boolean;
  nameOf: (workflowId: string) => string;
}

export function RecentExecutions({ executions, loading, nameOf }: Props) {
  const navigate = useNavigate();
  return (
    <div className="overflow-hidden rounded-lg border border-line bg-card">
      <div className="border-b border-line px-4 py-3.5 text-sm font-semibold">Recent Executions</div>
      {loading ? (
        [0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="flex items-center gap-3 px-4 py-[11px]">
            <Skeleton className="h-2 w-2 rounded-full" />
            <Skeleton className="h-3.5 flex-1" />
            <Skeleton className="h-3 w-12" />
          </div>
        ))
      ) : executions.length === 0 ? (
        <div className="px-4 py-8 text-center text-[13px] text-faint">No executions yet.</div>
      ) : (
        executions.map((e) => {
          const s = statusStyle(e.status);
          return (
            <button
              key={e.id}
              onClick={() => navigate(`/executions/${e.id}`)}
              className="flex w-full items-center gap-3 border-b border-line/60 px-4 py-[11px] text-left transition-colors last:border-0 hover:bg-hover"
            >
              <span
                className="h-2 w-2 shrink-0 rounded-full"
                style={{ background: s.color, boxShadow: `0 0 8px ${s.color}` }}
              />
              <span className="min-w-0 flex-1 truncate text-[13px] font-medium">{nameOf(e.workflowId)}</span>
              <span className="font-mono text-xs text-muted">{formatDuration(e.durationMs)}</span>
              <span className="w-[74px] text-right text-xs text-faint">{timeAgo(e.createdAt)}</span>
            </button>
          );
        })
      )}
    </div>
  );
}
