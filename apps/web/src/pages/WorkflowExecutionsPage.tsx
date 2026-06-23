import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { Placeholder } from '../components/Placeholder';

export function WorkflowExecutionsPage() {
  const { id } = useParams<{ id: string }>();
  const { data, isLoading } = useQuery({
    queryKey: ['executions', id],
    queryFn: () => api.executions.list({ workflowId: id }),
    enabled: !!id,
  });
  return (
    <Placeholder title="Workflow executions">
      {isLoading ? (
        <p>Loading…</p>
      ) : (
        <ul>
          {(data ?? []).map((e) => (
            <li key={e.id}>
              <strong>{e.status}</strong> <span style={{ opacity: 0.5 }}>{e.createdAt}</span>
            </li>
          ))}
        </ul>
      )}
    </Placeholder>
  );
}
