import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, ApiError, type ExecutionDetail, type ExecutionFilters } from '../lib/api';
import { toast } from '../components/ui/toast';

const LIVE = new Set(['RUNNING', 'PENDING', 'WAITING']);

function errMessage(err: unknown): string {
  return err instanceof ApiError ? err.message : 'Something went wrong. Please try again.';
}

export function useExecutions(filters?: ExecutionFilters) {
  return useQuery({
    queryKey: ['executions', filters ?? {}],
    queryFn: () => api.executions.list(filters),
    staleTime: 10_000,
  });
}

export function useExecutionDetail(id: string | undefined) {
  return useQuery({
    queryKey: ['execution', id],
    queryFn: () => api.executions.get(id as string),
    enabled: !!id,
    // Poll every 3s while the run is still in flight, then stop.
    refetchInterval: (query) => {
      const data = query.state.data as ExecutionDetail | undefined;
      return data && LIVE.has(data.status) ? 3000 : false;
    },
  });
}

export function useRetryExecution() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.executions.retry(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['executions'] });
      toast.success('Execution re-queued.');
    },
    onError: (err) => toast.error(errMessage(err)),
  });
}

export function useCancelExecution() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.executions.cancel(id),
    onSuccess: (_d, id) => {
      qc.invalidateQueries({ queryKey: ['executions'] });
      qc.invalidateQueries({ queryKey: ['execution', id] });
    },
    onError: (err) => toast.error(errMessage(err)),
  });
}
