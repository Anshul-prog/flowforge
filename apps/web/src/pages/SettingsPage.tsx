import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, ApiError } from '../lib/api';
import { useAuthStore } from '../stores/authStore';
import { initials, formatMonthYear } from '../lib/format';
import { Skeleton } from '../components/ui/Skeleton';
import { Spinner } from '../components/ui/Spinner';
import { toast } from '../components/ui/toast';

type Tab = 'general' | 'members' | 'billing';
const TABS: { key: Tab; label: string }[] = [
  { key: 'general', label: 'General' },
  { key: 'members', label: 'Members' },
  { key: 'billing', label: 'Billing' },
];

const ROLE_STYLE: Record<string, { bg: string; fg: string }> = {
  OWNER: { bg: 'rgba(99,102,241,0.14)', fg: '#a5b4fc' },
  ADMIN: { bg: 'rgba(245,158,11,0.14)', fg: '#fbbf24' },
  BUILDER: { bg: 'rgba(59,130,246,0.14)', fg: '#60a5fa' },
  VIEWER: { bg: 'rgba(71,85,105,0.18)', fg: '#94A3B8' },
};

const AVATAR_GRADIENTS = [
  'linear-gradient(135deg,#22C55E,#16a34a)',
  'linear-gradient(135deg,#F59E0B,#d97706)',
  'linear-gradient(135deg,#3B82F6,#2563eb)',
  'linear-gradient(135deg,#A855F7,#7c3aed)',
  'linear-gradient(135deg,#EF4444,#dc2626)',
];

export function SettingsPage() {
  const org = useAuthStore((s) => s.org);
  const user = useAuthStore((s) => s.user);
  const [tab, setTab] = useState<Tab>('members');

  return (
    <div className="max-w-[1000px] px-8 py-7">
      <h1 className="mb-[18px] text-[22px] font-semibold tracking-[-0.02em]">Settings</h1>
      <div className="mb-6 flex gap-1 border-b border-line">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`-mb-px px-4 py-2.5 text-[13px] font-medium transition-colors ${
              tab === t.key
                ? 'border-b-2 border-brand text-fg'
                : 'border-b-2 border-transparent text-muted hover:text-fg'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'members' && <MembersTab orgId={org?.id} />}
      {tab === 'general' && <GeneralTab orgName={org?.name} userName={user?.name} userEmail={user?.email} />}
      {tab === 'billing' && (
        <div className="rounded-lg border border-line bg-card px-6 py-12 text-center text-[13px] text-faint">
          Billing is on the roadmap. You&apos;re currently on the Free plan.
        </div>
      )}
    </div>
  );
}

function GeneralTab({
  orgName,
  userName,
  userEmail,
}: {
  orgName?: string;
  userName?: string;
  userEmail?: string;
}) {
  return (
    <div className="rounded-lg border border-line bg-card p-[18px]">
      <div className="mb-4 text-sm font-semibold">Workspace</div>
      <Row label="Organization" value={orgName ?? '—'} />
      <Row label="Your name" value={userName ?? '—'} />
      <Row label="Email" value={userEmail ?? '—'} />
      <p className="mt-3 text-[11px] text-faint">Renaming your workspace will be available soon.</p>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid grid-cols-[140px_1fr] items-center border-b border-line/60 py-2.5 last:border-0">
      <span className="text-[13px] text-muted">{label}</span>
      <span className="text-[13px] font-medium text-fg">{value}</span>
    </div>
  );
}

function MembersTab({ orgId }: { orgId?: string }) {
  const qc = useQueryClient();
  const members = useQuery({
    queryKey: ['org-members', orgId],
    queryFn: () => api.orgs.members(orgId as string),
    enabled: !!orgId,
  });
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('BUILDER');

  const invite = useMutation({
    mutationFn: () => api.orgs.invite(orgId as string, { email: email.trim(), role }),
    onSuccess: () => {
      setEmail('');
      qc.invalidateQueries({ queryKey: ['org-members', orgId] });
      toast.success('Member invited.');
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Could not invite member.'),
  });

  const submitInvite = (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      toast.error('Enter an email address.');
      return;
    }
    invite.mutate();
  };

  const list = members.data ?? [];

  return (
    <>
      <div className="mb-[30px]">
        <div className="text-[15px] font-semibold">Team Members</div>
        <div className="mb-4 text-[13px] text-muted">
          {list.length} member{list.length === 1 ? '' : 's'} in your workspace
        </div>
        <div className="overflow-hidden rounded-lg border border-line bg-card">
          <div className="grid grid-cols-[1fr_130px_110px] border-b border-line px-4 py-2.5 text-[11px] font-medium uppercase tracking-[0.04em] text-faint">
            <span>Member</span>
            <span>Role</span>
            <span>Joined</span>
          </div>
          {members.isLoading ? (
            [0, 1, 2].map((i) => (
              <div key={i} className="grid grid-cols-[1fr_130px_110px] items-center px-4 py-3">
                <Skeleton className="h-8 w-44" />
                <Skeleton className="h-4 w-16" />
                <Skeleton className="h-3 w-16" />
              </div>
            ))
          ) : list.length === 0 ? (
            <div className="px-4 py-8 text-center text-[13px] text-faint">No members yet.</div>
          ) : (
            list.map((m, i) => {
              const rs = ROLE_STYLE[m.role] ?? ROLE_STYLE.VIEWER;
              return (
                <div
                  key={m.id}
                  className="grid grid-cols-[1fr_130px_110px] items-center border-b border-line/60 px-4 py-3 last:border-0"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold text-white"
                      style={{ background: AVATAR_GRADIENTS[i % AVATAR_GRADIENTS.length] }}
                    >
                      {initials(m.name)}
                    </span>
                    <div className="min-w-0">
                      <div className="text-[13px] font-medium">{m.name}</div>
                      <div className="truncate text-xs text-faint">{m.email}</div>
                    </div>
                  </div>
                  <span>
                    <span
                      className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                      style={{ background: rs.bg, color: rs.fg }}
                    >
                      {m.role.charAt(0) + m.role.slice(1).toLowerCase()}
                    </span>
                  </span>
                  <span className="text-xs text-muted">{formatMonthYear(m.joinedAt)}</span>
                </div>
              );
            })
          )}
        </div>
      </div>

      <form onSubmit={submitInvite} className="rounded-lg border border-line bg-card p-[18px]">
        <div className="text-sm font-semibold">Invite Member</div>
        <div className="mb-3.5 text-[13px] text-muted">New members are added to your workspace immediately.</div>
        <div className="flex flex-wrap items-center gap-2.5">
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="colleague@company.com"
            className="min-w-[240px] flex-1 rounded border border-line bg-ink px-3 py-2.5 text-[13px] text-fg outline-none focus:border-brand"
          />
          <select
            value={role}
            onChange={(e) => setRole(e.target.value)}
            className="rounded border border-line bg-ink px-3 py-2.5 text-[13px] text-fg outline-none focus:border-brand"
          >
            <option value="ADMIN">Admin</option>
            <option value="BUILDER">Builder</option>
            <option value="VIEWER">Viewer</option>
          </select>
          <button
            type="submit"
            disabled={invite.isPending}
            className="flex items-center gap-2 rounded-md bg-brand px-4 py-2.5 text-[13px] font-semibold text-white transition-colors hover:bg-brand-600 disabled:opacity-70"
          >
            {invite.isPending && <Spinner size={14} />}
            Send Invite
          </button>
        </div>
      </form>
    </>
  );
}
