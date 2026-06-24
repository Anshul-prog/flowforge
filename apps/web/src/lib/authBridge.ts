/**
 * Tiny indirection so `lib/api.ts` can update or clear the auth store on token
 * refresh / 401 without importing the Zustand store (which would create an
 * import cycle: store -> api -> store). The store registers its handlers once
 * at module init; the api layer calls these.
 */
interface AuthHandlers {
  setToken: (token: string) => void;
  clear: () => void;
}

let handlers: AuthHandlers | null = null;

export function registerAuthHandlers(next: AuthHandlers): void {
  handlers = next;
}

export function bridgeSetToken(token: string): void {
  handlers?.setToken(token);
}

export function bridgeClearAuth(): void {
  handlers?.clear();
}
