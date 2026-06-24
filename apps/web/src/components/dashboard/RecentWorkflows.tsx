import { useNavigate } from 'react-router-dom';
import type { WorkflowSummary } from '../../lib/api';
import { timeAgo } from '../../lib/format';
import { Skeleton } from '../ui/Skeleton';
import { WorkflowStatusBadge } from '../workflows/WorkflowStatusBadge';

export function RecentWorkflows({ workflows, loading }: { workflows: WorkflowSummary[]; loading: boolean }) {
  const navigate = useNavigate();
  return (
    <div className="overflow-hidden rounded-lg border border-line bg-card">
      <div className="flex items-center justify-between border-b border-line px-4 py-3.5">
        <span className="text-sm font-semibold">Recent Workflows</span>
        <button
          onClick={() => navigate('/workflows')}
          className="text-xs text-brand transition-colors hover:text-brand-400"
        >
          View all
        </button>
      </div>
      <div className="grid grid-cols-[1fr_90px_120px] border-b border-line px-4 py-2.5 text-[11px] font-medium uppercase tracking-[0.04em] text-faint">
        <span>Name</span>
        <span>Status</span>
        <span>Updated</span>
      </div>
      {loading ? (
        [0, 1, 2, 3].map((i) => (
          <div key={i} className="grid grid-cols-[1fr_90px_120px] items-center px-4 py-3">
            <Skeleton className="h-3.5 w-40" />
            <Skeleton className="h-4 w-16" />
            <Skeleton className="h-3 w-20" />
          </div>
        ))
      ) : workflows.length === 0 ? (
        <div className="px-4 py-8 text-center text-[13px] text-faint">No workflows yet.</div>
      ) : (
        workflows.map((w) => (
          <button
            key={w.id}
            onClick={() => navigate(`/workflows/${w.id}/edit`)}
            className="grid w-full grid-cols-[1fr_90px_120px] items-center border-b border-line/60 px-4 py-3 text-left text-[13px] transition-colors last:border-0 hover:bg-hover"
          >
            <span className="flex min-w-0 items-center gap-2.5 font-medium">
              <span
                className="h-[7px] w-[7px] shrink-0 rounded-full"
                style={{ background: w.isActive ? '#22C55E' : '#475569' }}
              />
              <span className="truncate">{w.name}</span>
            </span>
            <span>
              <WorkflowStatusBadge active={w.isActive} />
            </span>
            <span className="text-xs text-muted">{timeAgo(w.updatedAt)}</span>
          </button>
        ))
      )}
    </div>
  );
}
