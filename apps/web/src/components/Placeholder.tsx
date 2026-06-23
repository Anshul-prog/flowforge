import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

const NAV: ReadonlyArray<[string, string]> = [
  ['/dashboard', 'Dashboard'],
  ['/workflows', 'Workflows'],
  ['/executions', 'Executions'],
  ['/credentials', 'Credentials'],
  ['/settings', 'Settings'],
];

/** Unstyled placeholder shell for scaffolded routes (design applied separately). */
export function Placeholder({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div style={{ padding: 24, fontFamily: 'system-ui, sans-serif' }}>
      <h1 style={{ fontSize: 22, fontWeight: 700 }}>{title}</h1>
      <nav style={{ display: 'flex', gap: 12, marginTop: 12 }}>
        {NAV.map(([to, label]) => (
          <Link key={to} to={to}>
            {label}
          </Link>
        ))}
      </nav>
      <div style={{ marginTop: 16 }}>{children}</div>
      <p style={{ marginTop: 16, opacity: 0.55, fontSize: 13 }}>
        Scaffold placeholder — UI design applied separately.
      </p>
    </div>
  );
}
