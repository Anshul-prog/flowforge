import { useNavigate } from 'react-router-dom';
import type { WorkflowSummary } from '../../lib/api';
import { timeAgo } from '../../lib/format';
import { Switch } from '../ui/Switch';
import { WorkflowStatusBadge } from './WorkflowStatusBadge';
import { WorkflowActionsMenu } from './WorkflowActionsMenu';
import { useActivateWorkflow } from '../../hooks/useWorkflows';

export function WorkflowCard({ workflow }: { workflow: WorkflowSummary }) {
  const navigate = useNavigate();
  const activate = useActivateWorkflow();

  return (
    <div className="flex items-center gap-4 rounded-lg border border-line bg-card px-[18px] py-4 transition-colors hover:border-line-2 hover:bg-card-2">
      <div className="min-w-0 flex-1">
        <div className="mb-1.5 flex items-center gap-2.5">
          <span className="text-[15px] font-semibold">{workflow.name}</span>
          <WorkflowStatusBadge active={workflow.isActive} />
        </div>
        <p className="mb-2.5 truncate text-[13px] text-muted">
          {workflow.description || 'No description'}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          {workflow.tags.map((t) => (
            <span
              key={t}
              className="rounded border border-line bg-raised px-2 py-0.5 text-[11px] text-muted"
            >
              {t}
            </span>
          ))}
          <span className="ml-1 text-xs text-faint">Updated {timeAgo(workflow.updatedAt)}</span>
        </div>
      </div>
      <div className="flex items-center gap-3.5">
        <Switch
          checked={workflow.isActive}
          onChange={(next) => activate.mutate({ id: workflow.id, active: next })}
          title={workflow.isActive ? 'Deactivate' : 'Activate'}
        />
        <button
          onClick={() => navigate(`/workflows/${workflow.id}/edit`)}
          className="rounded-md border border-line bg-raised px-3.5 py-1.5 text-[13px] font-medium text-fg transition-colors hover:border-brand hover:text-white"
        >
          Edit
        </button>
        <WorkflowActionsMenu workflow={workflow} />
      </div>
    </div>
  );
}
