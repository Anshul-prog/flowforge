import type { LucideIcon } from 'lucide-react';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
}

/** Centered empty placeholder with an icon and an optional call-to-action. */
export function EmptyState({ icon: Icon, title, description, actionLabel, onAction }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-line bg-card/40 px-6 py-16 text-center">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-raised text-faint">
        <Icon size={22} />
      </div>
      <div className="text-[15px] font-semibold text-fg">{title}</div>
      {description && <div className="mt-1.5 max-w-sm text-[13px] text-muted">{description}</div>}
      {actionLabel && onAction && (
        <button
          onClick={onAction}
          className="mt-5 rounded-md bg-brand px-4 py-2 text-[13px] font-semibold text-white transition-colors hover:bg-brand-600"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
