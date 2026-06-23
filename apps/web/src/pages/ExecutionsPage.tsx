import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { Placeholder } from '../components/Placeholder';

export function ExecutionsPage() {
  const { data, isLoading } = useQuery({ queryKey: ['executions'], queryFn: () => api.executions.list() });
  return (
    <Placeholder title="Executions">
      {isLoading ? (
        <p>Loading…</p>
      ) : (
        <ul>
          {(data ?? []).map((e) => (
            <li key={e.id}>
              <strong>{e.status}</strong> — {e.workflowId} <span style={{ opacity: 0.5 }}>{e.createdAt}</span>
            </li>
          ))}
        </ul>
      )}
    </Placeholder>
  );
}
