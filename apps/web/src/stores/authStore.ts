import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { api, type ActiveOrg, type AuthResponse, type SessionUser } from '../lib/api';

interface AuthState {
  user: SessionUser | null;
  org: ActiveOrg | null;
  token: string | null;
  login: (email: string, password: string) => Promise<void>;
  register: (input: { name: string; email: string; password: string; orgName: string }) => Promise<void>;
  logout: () => Promise<void>;
  setSession: (data: AuthResponse) => void;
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
    }),
    { name: 'flowforge-auth' },
  ),
);
