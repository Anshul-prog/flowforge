import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { api, type ActiveOrg, type AuthResponse, type SessionUser } from '../lib/api';
import { registerAuthHandlers } from '../lib/authBridge';

interface AuthState {
  user: SessionUser | null;
  org: ActiveOrg | null;
  token: string | null;
  login: (email: string, password: string) => Promise<void>;
  register: (input: { name: string; email: string; password: string; orgName: string }) => Promise<void>;
  logout: () => Promise<void>;
  setSession: (data: AuthResponse) => void;
  setToken: (token: string) => void;
  clearSession: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      org: null,
      token: null,
      login: async (email, password) => {
        const data = await api.auth.login({ email, password });
        set({ user: data.user, org: data.org, token: data.accessToken });
      },
      register: async (input) => {
        const data = await api.auth.register(input);
        set({ user: data.user, org: data.org, token: data.accessToken });
      },
      logout: async () => {
        await api.auth.logout().catch(() => undefined);
        set({ user: null, org: null, token: null });
      },
      setSession: (data) => set({ user: data.user, org: data.org, token: data.accessToken }),
      setToken: (token) => set({ token }),
      clearSession: () => set({ user: null, org: null, token: null }),
    }),
    { name: 'flowforge-auth' },
  ),
);

// Let the API layer push refreshed tokens / clear the session on auth failure.
registerAuthHandlers({
  setToken: (token) => useAuthStore.getState().setToken(token),
  clear: () => useAuthStore.getState().clearSession(),
});
