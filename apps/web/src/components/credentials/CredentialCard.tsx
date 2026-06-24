import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import type { CredentialSummary } from '@flowforge/types';
import { timeAgo } from '../../lib/format';
import { serviceForNodeType } from './services';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { useDeleteCredential } from '../../hooks/useCredentials';

export function CredentialCard({ credential }: { credential: CredentialSummary }) {
  const remove = useDeleteCredential();
  const [confirming, setConfirming] = useState(false);
  const svc = serviceForNodeType(credential.nodeType);

  return (
    <div className="flex items-center gap-3.5 rounded-lg border border-line bg-card px-4 py-3.5 transition-colors hover:border-line-2">
      <span
        className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-lg text-sm font-bold"
        style={{ background: svc.bg, color: svc.fg }}
      >
        {svc.initial}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2.5">
          <span className="text-sm font-semibold">{credential.name}</span>
          <span className="shrink-0 whitespace-nowrap rounded border border-line bg-raised px-2 py-0.5 text-[11px] font-medium text-muted">
            {credential.type}
          </span>
        </div>
        <div className="mt-0.5 text-xs text-faint">
          For {credential.nodeType} · Updated {timeAgo(credential.updatedAt)}
        </div>
      </div>
      <button
        onClick={() => setConfirming(true)}
        className="flex items-center gap-1.5 rounded-md border border-line px-3 py-1.5 text-[13px] text-muted transition-colors hover:border-[#EF4444] hover:text-[#EF4444]"
      >
        <Trash2 size={14} /> Delete
      </button>

      <ConfirmDialog
        open={confirming}
        onClose={() => setConfirming(false)}
        onConfirm={() => remove.mutate(credential.id, { onSuccess: () => setConfirming(false) })}
        title="Delete credential?"
        message={`“${credential.name}” will be removed. Workflows using it will fail until reconnected.`}
        confirmLabel="Delete"
        danger
        busy={remove.isPending}
      />
    </div>
  );
}
