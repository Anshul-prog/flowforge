import { useState } from 'react';
import { KeyRound, Plus } from 'lucide-react';
import { useCredentials } from '../hooks/useCredentials';
import { CredentialCard } from '../components/credentials/CredentialCard';
import { AddCredentialModal } from '../components/credentials/AddCredentialModal';
import { EmptyState } from '../components/ui/EmptyState';
import { Skeleton } from '../components/ui/Skeleton';

export function CredentialsPage() {
  const { data, isLoading } = useCredentials();
  const [adding, setAdding] = useState(false);
  const list = data ?? [];

  return (
    <div className="max-w-[1080px] px-8 py-7">
      <div className="mb-5 flex items-center justify-between">
        <div>
          <h1 className="text-[22px] font-semibold tracking-[-0.02em]">Credentials</h1>
          <p className="mt-1 text-[13px] text-muted">Securely stored connections used across your workflows.</p>
        </div>
        <button
          onClick={() => setAdding(true)}
          className="flex items-center gap-1.5 rounded-md bg-brand px-3.5 py-2.5 text-[13px] font-semibold text-white transition-colors hover:bg-brand-600"
        >
          <Plus size={15} /> Add Credential
        </button>
      </div>

      {isLoading ? (
        <div className="flex flex-col gap-2.5">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-[68px] w-full" />
          ))}
        </div>
      ) : list.length === 0 ? (
        <EmptyState
          icon={KeyRound}
          title="No credentials yet"
          description="Connect Slack, Gmail, GitHub and more so your nodes can authenticate."
          actionLabel="Add Credential"
          onAction={() => setAdding(true)}
        />
      ) : (
        <div className="flex flex-col gap-2.5">
          {list.map((c) => (
            <CredentialCard key={c.id} credential={c} />
          ))}
        </div>
      )}

      <AddCredentialModal open={adding} onClose={() => setAdding(false)} />
    </div>
  );
}
