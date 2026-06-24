import { useNavigate } from 'react-router-dom';
import { Check } from 'lucide-react';
import type { OnboardingStatus } from '../../lib/api';
import { Skeleton } from '../ui/Skeleton';

interface Props {
  status?: OnboardingStatus;
  loading: boolean;
}

/** Getting-started checklist. Hides itself once all three steps are complete. */
export function OnboardingChecklist({ status, loading }: Props) {
  const navigate = useNavigate();

  if (loading) {
    return (
      <div className="rounded-lg border border-line bg-card p-[18px]">
        <Skeleton className="mb-4 h-4 w-28" />
        <Skeleton className="mb-4 h-1.5 w-full" />
        <Skeleton className="mb-3 h-4 w-full" />
        <Skeleton className="mb-3 h-4 w-full" />
        <Skeleton className="h-4 w-full" />
      </div>
    );
  }
  if (!status) return null;

  const steps = [
    { done: status.hasWorkflow, label: 'Create your first workflow', go: () => navigate('/workflows') },
    { done: status.hasCredential, label: 'Add a credential', go: () => navigate('/credentials') },
    { done: status.hasExecution, label: 'Run your first execution', go: () => navigate('/workflows') },
  ];
  const doneCount = steps.filter((s) => s.done).length;
  if (doneCount === steps.length) return null; // fully onboarded → hide

  return (
    <div className="rounded-lg border border-line bg-gradient-to-b from-[#15151f] to-card p-[18px]">
      <div className="text-sm font-semibold">Get started</div>
      <div className="mb-4 text-xs text-muted">Finish setting up your workspace</div>
      <div className="mb-[18px] h-[5px] overflow-hidden rounded-full bg-line">
        <div
          className="h-full rounded-full bg-gradient-to-r from-brand to-violet transition-[width]"
          style={{ width: `${(doneCount / steps.length) * 100}%` }}
        />
      </div>
      <div className="flex flex-col gap-3">
        {steps.map((step) => (
          <button
            key={step.label}
            onClick={step.done ? undefined : step.go}
            className={`flex items-center gap-[11px] text-left ${step.done ? 'cursor-default' : ''}`}
          >
            {step.done ? (
              <span className="flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full bg-[#22C55E]">
                <Check size={13} strokeWidth={3} className="text-[#06210f]" />
              </span>
            ) : (
              <span className="h-[22px] w-[22px] shrink-0 rounded-full border-[1.5px] border-dashed border-faint" />
            )}
            <span
              className={`text-[13px] ${
                step.done ? 'text-muted line-through' : 'font-medium text-fg'
              }`}
            >
              {step.label}
              {!step.done && ' →'}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
