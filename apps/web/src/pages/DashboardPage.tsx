import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import { useAuthStore } from '../stores/authStore';

export function DashboardPage() {
  const org = useAuthStore((s) => s.org);
  const workflows = useQuery({ queryKey: ['workflows'], queryFn: () => api.workflows.list() });
  const executions = useQuery({ queryKey: ['executions'], queryFn: () => api.executions.list() });

  return (
    <div style={{ padding: 24, fontFamily: 'system-ui, sans-serif' }}>
      <h1 style={{ fontSize: 22, fontWeight: 700 }}>Dashboard</h1>
      <p style={{ opacity: 0.6 }}>{org ? `Organization: ${org.name}` : 'No active organization'}</p>
      <div style={{ display: 'flex', gap: 24, marginTop: 16 }}>
        <div>Workflows: {workflows.isLoading ? '…' : (workflows.data?.length ?? 0)}</div>
        <div>Executions: {executions.isLoading ? '…' : (executions.data?.length ?? 0)}</div>
      </div>
      <nav style={{ display: 'flex', gap: 12, marginTop: 16 }}>
        <Link to="/workflows">Workflows</Link>
        <Link to="/workflows/new">New workflow</Link>
        <Link to="/executions">Executions</Link>
        <Link to="/credentials">Credentials</Link>
        <Link to="/settings">Settings</Link>
      </nav>
    </div>
  );
}
