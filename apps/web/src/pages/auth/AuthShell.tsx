import type { ReactNode } from 'react';
import { Logo } from '../../components/ui/Logo';

/** Shared backdrop for the auth screens: radial brand glow + dotted grid. */
export function AuthShell({ children, footer }: { children: ReactNode; footer?: ReactNode }) {
  return (
    <div
      className="relative flex h-screen items-center justify-center overflow-hidden"
      style={{
        background:
          'radial-gradient(900px 500px at 50% -10%, rgba(99,102,241,0.12), transparent 70%), #0A0A0F',
      }}
    >
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage: 'radial-gradient(rgba(255,255,255,0.025) 1px, transparent 1px)',
          backgroundSize: '28px 28px',
        }}
      />
      <div className="relative w-[380px]">
        <div className="mb-[30px] flex items-center justify-center gap-[11px]">
          <Logo size={38} rounded={10} />
          <span className="text-[21px] font-semibold tracking-[-0.02em]">FlowForge</span>
        </div>
        <div className="rounded-xl border border-line bg-card px-7 py-[30px] shadow-[0_24px_60px_rgba(0,0,0,0.5)]">
          {children}
        </div>
        {footer && <p className="mt-5 text-center text-[13px] text-muted">{footer}</p>}
      </div>
    </div>
  );
}

export const inputClass =
  'w-full rounded border border-line bg-ink px-3 py-2.5 text-sm text-fg outline-none transition focus:border-brand focus:ring-[3px] focus:ring-brand/[0.15]';
export const labelClass = 'mb-1.5 block text-xs font-medium text-muted';
