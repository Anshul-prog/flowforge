import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Plus, TrendingUp, Workflow, Zap } from 'lucide-react';
import { api } from '../lib/api';
import { useAuthStore } from '../stores/authStore';
import { useWorkflows } from '../hooks/useWorkflows';
import { useExecutions } from '../hooks/useExecutions';
import { StatCard } from '../components/dashboard/StatCard';
import { RecentWorkflows } from '../components/dashboard/RecentWorkflows';
import { RecentExecutions } from '../components/dashboard/RecentExecutions';
import { OnboardingChecklist } from '../components/dashboard/OnboardingChecklist';
import { NewWorkflowDialog } from '../components/workflows/NewWorkflowDialog';

const TERMINAL = new Set(['SUCCESS', 'ERROR', 'CANCELLED']);

function isToday(iso?: string | null): boolean {
  if (!iso) return false;
  const d = new Date(iso);
  const now = new Date();
  return (
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  );
}

export function DashboardPage() {
  const user = useAuthStore((s) => s.user);
  const [creating, setCreating] = useState(false);

  const workflows = useWorkflows();
  const executions = useExecutions();
  const onboarding = useQuery({ queryKey: ['onboarding'], queryFn: () => api.onboarding.status() });

  const wfList = workflows.data ?? [];
  const exList = executions.data ?? [];

  const nameById = useMemo(() => {
    const map = new Map(wfList.map((w) => [w.id, w.name]));
    return (id: string) => map.get(id) ?? 'Workflow';
  }, [wfList]);

  const executionsToday = exList.filter((e) => isToday(e.createdAt)).length;
  const terminal = exList.filter((e) => TERMINAL.has(e.status));
  const successRate = terminal.length
    ? `${Math.round((terminal.filter((e) => e.status === 'SUCCESS').length / terminal.length) * 100)}%`
    : '—';

  const firstName = user?.name?.split(/\s+/)[0] ?? 'there';

  return (
    <div className="max-w-[1180px] px-8 py-7">
      <div className="mb-6 flex items-start justify-between">
        <div>
          <h1 className="text-[22px] font-semibold tracking-[-0.02em]">Welcome back, {firstName}</h1>
          <p className="mt-1 text-[13px] text-muted">Here&apos;s what&apos;s happening across your workspace today.</p>
        </div>
        <button
          onClick={() => setCreating(true)}
          className="flex items-center gap-1.5 rounded-md bg-brand px-3.5 py-2.5 text-[13px] font-semibold text-white transition-colors hover:bg-brand-600"
        >
          <Plus size={15} /> New Workflow
        </button>
      </div>

      <div className="mb-6 grid grid-cols-1 gap-3.5 sm:grid-cols-3">
        <StatCard
          label="Total Workflows"
          icon={Workflow}
          iconColor="#6366F1"
          value={wfList.length}
          sub={`${wfList.filter((w) => w.isActive).length} active`}
          subColor="#22C55E"
          loading={workflows.isLoading}
        />
        <StatCard
          label="Executions Today"
          icon={Zap}
          iconColor="#3B82F6"
          value={executionsToday}
          sub={`${exList.length} total recent`}
          loading={executions.isLoading}
        />
        <StatCard
          label="Success Rate"
          icon={TrendingUp}
          iconColor="#22C55E"
          value={successRate}
          sub={terminal.length ? `across ${terminal.length} finished runs` : 'no finished runs yet'}
          loading={executions.isLoading}
        />
      </div>

      <div className="grid grid-cols-1 items-start gap-3.5 lg:grid-cols-[1fr_320px]">
        <div className="flex flex-col gap-3.5">
          <RecentWorkflows workflows={wfList.slice(0, 5)} loading={workflows.isLoading} />
          <RecentExecutions executions={exList.slice(0, 5)} loading={executions.isLoading} nameOf={nameById} />
        </div>
        <OnboardingChecklist status={onboarding.data} loading={onboarding.isLoading} />
      </div>

      <NewWorkflowDialog open={creating} onClose={() => setCreating(false)} />
    </div>
  );
}
