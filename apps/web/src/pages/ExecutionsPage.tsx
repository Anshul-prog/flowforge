import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Clock } from 'lucide-react';
import { useExecutions } from '../hooks/useExecutions';
import { useWorkflows } from '../hooks/useWorkflows';
import { formatDuration, timeAgo } from '../lib/format';
import { statusStyle } from '../lib/nodeMeta';
import { ExecutionStatusBadge } from '../components/executions/ExecutionStatusBadge';
import { EmptyState } from '../components/ui/EmptyState';
import { Skeleton } from '../components/ui/Skeleton';

const TABS: { label: string; status?: string }[] = [
  { label: 'All' },
  { label: 'Success', status: 'SUCCESS' },
  { label: 'Error', status: 'ERROR' },
  { label: 'Running', status: 'RUNNING' },
];

export function ExecutionsPage() {
  const navigate = useNavigate();
  const [tab, setTab] = useState(0);

  const { data, isLoading } = useExecutions(TABS[tab].status ? { status: TABS[tab].status } : undefined);
  const workflows = useWorkflows();
  const list = data ?? [];

  const nameById = useMemo(() => {
    const map = new Map((workflows.data ?? []).map((w) => [w.id, w.name]));
    return (id: string) => map.get(id) ?? 'Workflow';
  }, [workflows.data]);

  return (
    <div className="max-w-[1080px] px-8 py-7">
      <div className="mb-5">
        <h1 className="text-[22px] font-semibold tracking-[-0.02em]">Executions</h1>
        <p className="mt-1 text-[13px] text-muted">Every run across your workspace, newest first.</p>
      </div>

      <div className="mb-[18px] flex w-fit rounded border border-line bg-card p-[3px]">
        {TABS.map((t, i) => (
          <button
            key={t.label}
            onClick={() => setTab(i)}
            className={`rounded-[3px] px-3.5 py-[5px] text-[13px] font-medium transition-colors ${
              tab === i ? 'bg-raised text-fg' : 'text-muted hover:text-fg'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="overflow-hidden rounded-lg border border-line bg-card">
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="flex items-center gap-3 px-4 py-3.5">
              <Skeleton className="h-2 w-2 rounded-full" />
              <Skeleton className="h-3.5 flex-1" />
              <Skeleton className="h-4 w-16" />
              <Skeleton className="h-3 w-14" />
            </div>
          ))}
        </div>
      ) : list.length === 0 ? (
        <EmptyState
          icon={Clock}
          title="No executions yet"
          description="Run a workflow from the canvas editor and its execution history will appear here."
        />
      ) : (
        <div className="overflow-hidden rounded-lg border border-line bg-card">
          {list.map((e) => {
            const s = statusStyle(e.status);
            return (
              <button
                key={e.id}
                onClick={() => navigate(`/executions/${e.id}`)}
                className="flex w-full items-center gap-3 border-b border-line/60 px-4 py-3.5 text-left transition-colors last:border-0 hover:bg-hover"
              >
                <span
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{ background: s.color, boxShadow: `0 0 8px ${s.color}` }}
                />
                <span className="min-w-0 flex-1 truncate text-[13px] font-medium">{nameById(e.workflowId)}</span>
                <span className="hidden sm:block">
                  <ExecutionStatusBadge status={e.status} />
                </span>
                <span className="w-[60px] text-right font-mono text-xs text-muted">
                  {formatDuration(e.durationMs)}
                </span>
                <span className="w-[80px] text-right text-xs text-faint">{timeAgo(e.createdAt)}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
