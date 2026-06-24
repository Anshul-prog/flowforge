import { useMemo, useState } from 'react';
import { Plus, Search, Workflow as WorkflowIcon } from 'lucide-react';
import { useWorkflows } from '../hooks/useWorkflows';
import { WorkflowCard } from '../components/workflows/WorkflowCard';
import { NewWorkflowDialog } from '../components/workflows/NewWorkflowDialog';
import { EmptyState } from '../components/ui/EmptyState';
import { Skeleton } from '../components/ui/Skeleton';

type StatusTab = 'all' | 'active' | 'inactive';
const TABS: StatusTab[] = ['all', 'active', 'inactive'];

export function WorkflowListPage() {
  const [tab, setTab] = useState<StatusTab>('all');
  const [search, setSearch] = useState('');
  const [creating, setCreating] = useState(false);

  const { data, isLoading } = useWorkflows(tab === 'all' ? undefined : { status: tab });
  const all = data ?? [];

  const filtered = useMemo(
    () => all.filter((w) => w.name.toLowerCase().includes(search.trim().toLowerCase())),
    [all, search],
  );
  const activeCount = all.filter((w) => w.isActive).length;

  return (
    <div className="max-w-[1180px] px-8 py-7">
      <div className="mb-5 flex items-center justify-between">
        <div>
          <h1 className="text-[22px] font-semibold tracking-[-0.02em]">Workflows</h1>
          <p className="mt-1 text-[13px] text-muted">
            {all.length} workflow{all.length === 1 ? '' : 's'} · {activeCount} active
          </p>
        </div>
        <button
          onClick={() => setCreating(true)}
          className="flex items-center gap-1.5 rounded-md bg-brand px-3.5 py-2.5 text-[13px] font-semibold text-white transition-colors hover:bg-brand-600"
        >
          <Plus size={15} /> New Workflow
        </button>
      </div>

      <div className="mb-[18px] flex flex-wrap gap-2.5">
        <div className="flex min-w-[220px] flex-1 items-center gap-2 rounded border border-line bg-card px-3 py-2">
          <Search size={15} className="text-faint" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search workflows..."
            className="w-full bg-transparent text-[13px] text-fg outline-none"
          />
        </div>
        <div className="flex rounded border border-line bg-card p-[3px]">
          {TABS.map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`rounded-[3px] px-3.5 py-[5px] text-[13px] font-medium capitalize transition-colors ${
                tab === t ? 'bg-raised text-fg' : 'text-muted hover:text-fg'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="flex flex-col gap-2.5">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-[92px] w-full" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={WorkflowIcon}
          title={search ? 'No matching workflows' : 'No workflows yet'}
          description={
            search
              ? 'Try a different search term.'
              : 'Create your first workflow to start automating with triggers, actions, and AI.'
          }
          actionLabel={search ? undefined : 'New Workflow'}
          onAction={search ? undefined : () => setCreating(true)}
        />
      ) : (
        <div className="flex flex-col gap-2.5">
          {filtered.map((w) => (
            <WorkflowCard key={w.id} workflow={w} />
          ))}
        </div>
      )}

      <NewWorkflowDialog open={creating} onClose={() => setCreating(false)} />
    </div>
  );
}
