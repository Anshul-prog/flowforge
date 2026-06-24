/** Active / Inactive pill for a workflow (reflects the real `isActive` flag). */
export function WorkflowStatusBadge({ active }: { active: boolean }) {
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-semibold"
      style={
        active
          ? { background: 'rgba(34,197,94,0.12)', color: '#22C55E' }
          : { background: 'rgba(71,85,105,0.18)', color: '#94A3B8' }
      }
    >
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: active ? '#22C55E' : '#475569' }} />
      {active ? 'Active' : 'Inactive'}
    </span>
  );
}
