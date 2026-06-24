import { create } from 'zustand';
import { CheckCircle2, Info, X, XCircle } from 'lucide-react';

type ToastType = 'success' | 'error' | 'info';
interface ToastItem {
  id: number;
  type: ToastType;
  message: string;
}

interface ToastState {
  toasts: ToastItem[];
  push: (type: ToastType, message: string) => void;
  dismiss: (id: number) => void;
}

let counter = 0;

const useToastStore = create<ToastState>((set) => ({
  toasts: [],
  push: (type, message) => {
    const id = ++counter;
    set((s) => ({ toasts: [...s.toasts, { id, type, message }] }));
    setTimeout(() => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })), 4500);
  },
  dismiss: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}));

/** Imperative toast API usable from anywhere (event handlers, mutations). */
export const toast = {
  success: (message: string) => useToastStore.getState().push('success', message),
  error: (message: string) => useToastStore.getState().push('error', message),
  info: (message: string) => useToastStore.getState().push('info', message),
};

const ACCENT: Record<ToastType, { color: string; Icon: typeof Info }> = {
  success: { color: '#22C55E', Icon: CheckCircle2 },
  error: { color: '#EF4444', Icon: XCircle },
  info: { color: '#6366F1', Icon: Info },
};

export function Toaster() {
  const toasts = useToastStore((s) => s.toasts);
  const dismiss = useToastStore((s) => s.dismiss);
  return (
    <div className="pointer-events-none fixed bottom-5 right-5 z-[100] flex w-80 flex-col gap-2">
      {toasts.map((t) => {
        const { color, Icon } = ACCENT[t.type];
        return (
          <div
            key={t.id}
            className="animate-slideInR pointer-events-auto flex items-start gap-3 rounded-lg border border-line bg-card px-4 py-3 shadow-[0_12px_40px_rgba(0,0,0,0.5)]"
            style={{ borderLeft: `3px solid ${color}` }}
          >
            <Icon size={17} style={{ color }} className="mt-0.5 shrink-0" />
            <span className="flex-1 text-[13px] leading-snug text-fg">{t.message}</span>
            <button
              onClick={() => dismiss(t.id)}
              className="shrink-0 text-faint transition-colors hover:text-fg"
              aria-label="Dismiss"
            >
              <X size={15} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
