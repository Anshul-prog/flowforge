import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';

export function WorkflowsPage() {
  const { data, isLoading } = useQuery({ queryKey: ['workflows'], queryFn: () => api.workflows.list() });

  return (
    <div style={{ padding: 24, fontFamily: 'system-ui, sans-serif' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <h1 style={{ fontSize: 22, fontWeight: 700, flex: 1 }}>Workflows</h1>
        <Link to="/workflows/new">+ New</Link>
      </div>
      {isLoading ? (
        <p>Loading…</p>
      ) : (
        <ul style={{ marginTop: 12 }}>
          {(data ?? []).map((w) => (
            <li key={w.id}>
              <Link to={`/workflows/${w.id}/edit`}>{w.name}</Link>
              {w.isActive ? ' · active' : ''} ·{' '}
              <Link to={`/workflows/${w.id}/executions`} style={{ fontSize: 12 }}>
                executions
              </Link>
            </li>
          ))}
        </ul>
      )}
      <p style={{ marginTop: 16 }}>
        <Link to="/dashboard">← Dashboard</Link>
      </p>
    </div>
  );
}
