import { useNavigate, useParams } from 'react-router-dom';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { useExecutionDetail, useRetryExecution } from '../hooks/useExecutions';
import { useWorkflow } from '../hooks/useWorkflows';
import { formatDateTime, formatDuration } from '../lib/format';
import { ExecutionStatusBadge } from '../components/executions/ExecutionStatusBadge';
import { NodeExecutionRow } from '../components/executions/NodeExecutionRow';
import { Skeleton } from '../components/ui/Skeleton';

function titleCase(s: string): string {
  return s.charAt(0) + s.slice(1).toLowerCase();
}

export function ExecutionDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data, isLoading } = useExecutionDetail(id);
  const workflow = useWorkflow(data?.workflowId);
  const retry = useRetryExecution();

  if (isLoading || !data) {
    return (
      <div className="max-w-[1080px] px-8 py-7">
        <Skeleton className="mb-5 h-4 w-64" />
        <Skeleton className="mb-6 h-10 w-full" />
        <Skeleton className="mb-2 h-14 w-full" />
        <Skeleton className="mb-2 h-14 w-full" />
        <Skeleton className="h-14 w-full" />
      </div>
    );
  }

  const wfName = workflow.data?.name ?? 'Workflow';
  const firstErrorIdx = data.nodeRuns.findIndex((r) => r.status === 'ERROR');

  return (
    <div className="max-w-[1080px] px-8 py-7">
      <div className="mb-[18px] flex items-center gap-1.5 text-[13px] text-muted">
        <button onClick={() => navigate('/workflows')} className="transition-colors hover:text-fg">
          Workflows
        </button>
        <span className="text-faint">/</span>
        <button
          onClick={() => navigate(`/workflows/${data.workflowId}/edit`)}
          className="transition-colors hover:text-fg"
        >
          {wfName}
        </button>
        <span className="text-faint">/</span>
        <span className="font-mono text-fg">Execution #{data.id.slice(-6)}</span>
      </div>

      <div className="mb-6 flex flex-wrap items-center gap-[18px]">
        <ExecutionStatusBadge status={data.status} large />
        <Meta label="Duration" value={formatDuration(data.durationMs)} mono />
        <Meta label="Triggered by" value={`${titleCase(data.triggeredBy)} · ${titleCase(data.mode)}`} />
        <Meta label="Started" value={formatDateTime(data.startedAt ?? data.createdAt)} />
        <div className="ml-auto flex gap-2.5">
          <button
            onClick={() => retry.mutate(data.id)}
            disabled={retry.isPending}
            className="flex items-center gap-2 rounded-md border border-line bg-raised px-3.5 py-2 text-[13px] font-medium text-fg transition-colors hover:border-line-2 disabled:opacity-70"
          >
            <RefreshCw size={14} /> Retry
          </button>
          <button
            onClick={() => navigate(`/workflows/${data.workflowId}/edit`)}
            className="rounded-md border border-line bg-raised px-3.5 py-2 text-[13px] font-medium text-fg transition-colors hover:border-brand"
          >
            Open in editor
          </button>
        </div>
      </div>

      {data.status === 'ERROR' && data.errorMessage && (
        <div className="mb-5 flex items-start gap-3 rounded-md border border-[rgba(239,68,68,0.25)] bg-[rgba(239,68,68,0.08)] px-4 py-3">
          <AlertTriangle size={16} className="mt-0.5 shrink-0 text-[#EF4444]" />
          <div className="text-[13px] text-[#fca5a5]">{data.errorMessage}</div>
        </div>
      )}

      <div className="mb-3 text-sm font-semibold">Node execution timeline</div>
      {data.nodeRuns.length === 0 ? (
        <div className="rounded-lg border border-line bg-card px-4 py-8 text-center text-[13px] text-faint">
          No node runs recorded yet. This view refreshes automatically while the execution is in progress.
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {data.nodeRuns.map((run, i) => (
            <NodeExecutionRow
              key={run.id}
              run={run}
              executionId={data.id}
              defaultExpanded={i === firstErrorIdx}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function Meta({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex flex-col">
      <span className="text-[11px] text-faint">{label}</span>
      <span className={`text-[13px] ${mono ? 'font-mono' : ''}`}>{value}</span>
    </div>
  );
}
