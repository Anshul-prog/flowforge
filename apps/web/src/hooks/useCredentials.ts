import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, ApiError } from '../lib/api';
import { toast } from '../components/ui/toast';

function errMessage(err: unknown): string {
  return err instanceof ApiError ? err.message : 'Something went wrong. Please try again.';
}

export function useCredentials() {
  return useQuery({
    queryKey: ['credentials'],
    queryFn: () => api.credentials.list(),
    staleTime: 30_000,
  });
}

export function useCreateCredential() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (b: { name: string; type: string; nodeType: string; data: Record<string, unknown> }) =>
      api.credentials.create(b),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['credentials'] });
      toast.success('Credential saved.');
    },
    onError: (err) => toast.error(errMessage(err)),
  });
}

export function useDeleteCredential() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.credentials.remove(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['credentials'] });
      toast.success('Credential deleted.');
    },
    onError: (err) => toast.error(errMessage(err)),
  });
}
