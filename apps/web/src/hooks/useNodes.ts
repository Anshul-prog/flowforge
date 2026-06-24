import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';

/** All available node definitions (for the node picker + credential service grid). */
export function useNodes() {
  return useQuery({
    queryKey: ['nodes'],
    queryFn: () => api.nodes.list(),
    staleTime: Infinity,
  });
}

/** A single node definition (its property schema drives the config sidebar). */
export function useNodeDefinition(type: string | undefined) {
  return useQuery({
    queryKey: ['node', type],
    queryFn: () => api.nodes.get(type as string),
    enabled: !!type,
    staleTime: Infinity,
  });
}
