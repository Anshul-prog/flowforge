import { statusStyle } from '../../lib/nodeMeta';

/** Pill badge for an execution / node-run status (color + dot from the shared status map). */
export function ExecutionStatusBadge({ status, large = false }: { status: string; large?: boolean }) {
  const s = statusStyle(status);
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full font-semibold ${
        large ? 'px-4 py-1.5 text-[13px] tracking-[0.06em]' : 'px-2 py-0.5 text-[11px]'
      }`}
      style={{ background: s.bg, color: s.color, border: large ? `1px solid ${s.color}55` : undefined }}
    >
      <span
        className={`rounded-full ${large ? 'h-2 w-2' : 'h-1.5 w-1.5'} ${s.pulse ? 'animate-glowPulse' : ''}`}
        style={{ background: s.color }}
      />
      {large ? s.label.toUpperCase() : s.label}
    </span>
  );
}
