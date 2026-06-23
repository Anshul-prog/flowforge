import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { Placeholder } from '../components/Placeholder';

export function CredentialsPage() {
  const { data, isLoading } = useQuery({ queryKey: ['credentials'], queryFn: () => api.credentials.list() });
  return (
    <Placeholder title="Credentials">
      {isLoading ? (
        <p>Loading…</p>
      ) : (
        <ul>
          {(data ?? []).map((c) => (
            <li key={c.id}>
              {c.name} <span style={{ opacity: 0.5 }}>({c.type} · {c.nodeType})</span>
            </li>
          ))}
        </ul>
      )}
    </Placeholder>
  );
}
