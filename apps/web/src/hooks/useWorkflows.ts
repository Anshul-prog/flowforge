import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { WorkflowDefinition } from '@flowforge/types';
import { api, ApiError, type WorkflowFilters } from '../lib/api';
import { toast } from '../components/ui/toast';

function errMessage(err: unknown): string {
  return err instanceof ApiError ? err.message : 'Something went wrong. Please try again.';
}

export function useWorkflows(filters?: WorkflowFilters) {
  return useQuery({
    queryKey: ['workflows', filters ?? {}],
    queryFn: () => api.workflows.list(filters),
    staleTime: 30_000,
  });
}

export function useWorkflow(id: string | undefined) {
  return useQuery({
    queryKey: ['workflow', id],
    queryFn: () => api.workflows.get(id as string),
    enabled: !!id,
  });
}

export function useCreateWorkflow() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (b: { name: string; description?: string; tags?: string[] }) => api.workflows.create(b),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['workflows'] }),
    onError: (err) => toast.error(errMessage(err)),
  });
}

export function useUpdateWorkflow() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Record<string, unknown> }) => api.workflows.update(id, data),
    onSuccess: (_d, v) => {
      qc.invalidateQueries({ queryKey: ['workflows'] });
      qc.invalidateQueries({ queryKey: ['workflow', v.id] });
    },
    onError: (err) => toast.error(errMessage(err)),
  });
}

export function useActivateWorkflow() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, active }: { id: string; active: boolean }) => api.workflows.activate(id, active),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['workflows'] }),
    onError: (err) => toast.error(errMessage(err)),
  });
}

export function useDuplicateWorkflow() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.workflows.duplicate(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['workflows'] });
      toast.success('Workflow duplicated.');
    },
    onError: (err) => toast.error(errMessage(err)),
  });
}

export function useDeleteWorkflow() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.workflows.remove(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['workflows'] });
      toast.success('Workflow deleted.');
    },
    onError: (err) => toast.error(errMessage(err)),
  });
}

export function useSaveVersion() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, definition }: { id: string; definition: WorkflowDefinition }) =>
      api.workflows.saveVersion(id, { definition }),
    onSuccess: (_d, v) => qc.invalidateQueries({ queryKey: ['workflow', v.id] }),
    onError: (err) => toast.error(errMessage(err)),
  });
}

export function useExecuteWorkflow() {
  return useMutation({
    mutationFn: (id: string) => api.workflows.execute(id),
    onError: (err) => toast.error(errMessage(err)),
  });
}
