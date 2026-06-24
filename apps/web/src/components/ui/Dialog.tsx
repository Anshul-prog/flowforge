import { useEffect, type ReactNode } from 'react';
import { X } from 'lucide-react';

interface DialogProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  children: ReactNode;
  /** Tailwind width class, e.g. "w-[520px]". */
  widthClass?: string;
}

/** Centered modal with a blurred backdrop. Closes on ESC and backdrop click. */
export function Dialog({ open, onClose, title, subtitle, children, widthClass = 'w-[460px]' }: DialogProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      onClick={onClose}
      className="animate-fadeIn fixed inset-0 z-50 flex items-center justify-center bg-[rgba(5,5,9,0.7)] backdrop-blur-[3px]"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`${widthClass} max-h-[86vh] overflow-auto rounded-xl border border-line bg-card shadow-[0_24px_70px_rgba(0,0,0,0.6)]`}
      >
        {(title || subtitle) && (
          <div className="flex items-start justify-between border-b border-line px-5 py-[18px]">
            <div>
              {title && <div className="text-base font-semibold text-fg">{title}</div>}
              {subtitle && <div className="mt-0.5 text-xs text-muted">{subtitle}</div>}
            </div>
            <button
              onClick={onClose}
              className="text-lg leading-none text-faint transition-colors hover:text-fg"
              aria-label="Close"
            >
              <X size={18} />
            </button>
          </div>
        )}
        {children}
      </div>
    </div>
  );
}
