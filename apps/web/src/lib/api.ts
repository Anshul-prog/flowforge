import type {
  AiDiagnosisResult,
  ApiResponse,
  CredentialSummary,
  SerializableNodeDefinition,
  WorkflowDefinition,
} from '@flowforge/types';

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3001/api/v1';

export class ApiError extends Error {
  code: string;
  details?: unknown;
  constructor(code: string, message: string, details?: unknown) {
    super(message);
    this.code = code;
    this.details = details;
  }
}

/** Reads the access token persisted by the auth store (avoids importing the store). */
function getToken(): string | null {
  try {
    const raw = localStorage.getItem('flowforge-auth');
    if (!raw) return null;
    return (JSON.parse(raw) as { state?: { token?: string } }).state?.token ?? null;
  } catch {
    return null;
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getToken();
  const response = await fetch(`${API_URL}${path}`, {
    ...init,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init.headers ?? {}),
    },
  });
  const json = (await response
    .json()
    .catch(() => ({ success: false, error: { code: 'INTERNAL_ERROR', message: 'Invalid response' } }))) as ApiResponse<T>;
  if (!json.success) {
    throw new ApiError(json.error.code, json.error.message, json.error.details);
  }
  return json.data;
}

const get = <T>(path: string): Promise<T> => request<T>(path);
const post = <T>(path: string, body?: unknown): Promise<T> =>
  request<T>(path, { method: 'POST', body: body === undefined ? undefined : JSON.stringify(body) });
const put = <T>(path: string, body?: unknown): Promise<T> =>
  request<T>(path, { method: 'PUT', body: body === undefined ? undefined : JSON.stringify(body) });
const patch = <T>(path: string, body?: unknown): Promise<T> =>
  request<T>(path, { method: 'PATCH', body: body === undefined ? undefined : JSON.stringify(body) });
const del = <T>(path: string): Promise<T> => request<T>(path, { method: 'DELETE' });

function qs(query?: Record<string, string | undefined>): string {
  if (!query) return '';
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value != null) params.set(key, value);
  }
  const str = params.toString();
  return str ? `?${str}` : '';
}

export interface SessionUser {
  id: string;
  email: string;
  name: string;
  avatarUrl?: string | null;
}
export interface ActiveOrg {
  id: string;
  name: string;
  slug: string;
  role: string;
}
export interface AuthResponse {
  user: SessionUser;
  org: ActiveOrg;
  accessToken: string;
}
export interface WorkflowSummary {
  id: string;
  name: string;
  description?: string | null;
  isActive: boolean;
  isPublished: boolean;
  tags: string[];
  projectId?: string | null;
  activeVersionId?: string | null;
  createdAt: string;
  updatedAt: string;
}
export interface WorkflowDetail extends WorkflowSummary {
  definition: WorkflowDefinition | null;
}
export interface ExecutionSummary {
  id: string;
  workflowId: string;
  status: string;
  mode: string;
  triggeredBy: string;
  startedAt?: string | null;
  finishedAt?: string | null;
  durationMs?: number | null;
  errorMessage?: string | null;
  createdAt: string;
}

/** Typed client covering every API endpoint. Data fetching is wrapped with TanStack Query in components. */
export const api = {
  auth: {
    register: (b: { name: string; email: string; password: string; orgName: string }) =>
      post<AuthResponse>('/auth/register', b),
    login: (b: { email: string; password: string }) => post<AuthResponse>('/auth/login', b),
    refresh: () => post<{ accessToken: string }>('/auth/refresh'),
    logout: () => post<{ ok: boolean }>('/auth/logout'),
    me: () =>
      get<SessionUser & { memberships: { orgId: string; orgName: string; orgSlug: string; role: string }[] }>(
        '/auth/me',
      ),
  },
  users: {
    updateProfile: (b: { name?: string; avatarUrl?: string }) => patch<SessionUser>('/users/me', b),
  },
  orgs: {
    list: () => get<ActiveOrg[]>('/orgs'),
    create: (b: { name: string }) => post<ActiveOrg>('/orgs', b),
    members: (id: string) => get<unknown[]>(`/orgs/${id}/members`),
    invite: (id: string, b: { email: string; role: string }) => post(`/orgs/${id}/invite`, b),
  },
  workflows: {
    list: (q?: { projectId?: string; tag?: string; status?: string }) =>
      get<WorkflowSummary[]>(`/workflows${qs(q)}`),
    get: (id: string) => get<WorkflowDetail>(`/workflows/${id}`),
    create: (b: { name: string; description?: string; projectId?: string; tags?: string[] }) =>
      post<WorkflowDetail>('/workflows', b),
    update: (id: string, b: Record<string, unknown>) => put<WorkflowDetail>(`/workflows/${id}`, b),
    remove: (id: string) => del<{ id: string; deleted: boolean }>(`/workflows/${id}`),
    activate: (id: string, active?: boolean) => post<WorkflowDetail>(`/workflows/${id}/activate`, { active }),
    duplicate: (id: string) => post<WorkflowDetail>(`/workflows/${id}/duplicate`),
    versions: (id: string) => get<unknown[]>(`/workflows/${id}/versions`),
    saveVersion: (id: string, b: { definition: WorkflowDefinition; changelog?: string }) =>
      post(`/workflows/${id}/versions`, b),
    execute: (id: string, inputData?: Record<string, unknown>) =>
      post<{ executionId: string; status: string }>(`/workflows/${id}/execute`, { inputData }),
  },
  executions: {
    list: (q?: { workflowId?: string; status?: string }) => get<ExecutionSummary[]>(`/executions${qs(q)}`),
    get: (id: string) => get<unknown>(`/executions/${id}`),
    cancel: (id: string) => del(`/executions/${id}`),
    retry: (id: string) => post(`/executions/${id}/retry`),
  },
  credentials: {
    list: () => get<CredentialSummary[]>('/credentials'),
    create: (b: { name: string; type: string; nodeType: string; data: Record<string, unknown> }) =>
      post<CredentialSummary>('/credentials', b),
    remove: (id: string) => del(`/credentials/${id}`),
  },
  projects: {
    list: () => get<unknown[]>('/projects'),
    create: (b: { name: string; color?: string }) => post('/projects', b),
    remove: (id: string) => del(`/projects/${id}`),
  },
  nodes: {
    list: () => get<SerializableNodeDefinition[]>('/nodes'),
    get: (type: string) => get<SerializableNodeDefinition>(`/nodes/${type}`),
  },
  ai: {
    diagnose: (executionId: string) => post<AiDiagnosisResult>('/ai/diagnose', { executionId }),
    suggestNext: (b: { currentNodes: unknown[]; lastNodeType: string }) => post<unknown>('/ai/suggest-next', b),
    /** Streams the AI builder SSE: invokes onEvent for each {type,...} event. */
    buildStream: async (
      prompt: string,
      onEvent: (event: { type: string; [key: string]: unknown }) => void,
    ): Promise<void> => {
      const token = getToken();
      const response = await fetch(`${API_URL}/ai/build`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({ prompt }),
      });
      if (!response.body) return;
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const parts = buffer.split('\n\n');
        buffer = parts.pop() ?? '';
        for (const part of parts) {
          const line = part.trim();
          if (!line.startsWith('data:')) continue;
          try {
            onEvent(JSON.parse(line.slice(5).trim()) as { type: string; [key: string]: unknown });
          } catch {
            // ignore malformed event
          }
        }
      }
    },
  },
};
