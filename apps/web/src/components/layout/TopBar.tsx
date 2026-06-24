import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, History, Play, Sparkles } from 'lucide-react';
import type { WorkflowVersionSummary } from '../../lib/api';
import { formatDateTime, initials } from '../../lib/format';
import { Switch } from '../ui/Switch';
import { Spinner } from '../ui/Spinner';

interface TopBarProps {
  name: string;
  onNameCommit: (name: string) => void;
  savedLabel: string;
  onSave: () => void;
  saving: boolean;
  active: boolean;
  onToggleActive: () => void;
  onExecute: () => void;
  executing: boolean;
  onToggleAI: () => void;
  onBack: () => void;
  versions: WorkflowVersionSummary[];
  userName?: string;
}

export function TopBar(props: TopBarProps) {
  const [name, setName] = useState(props.name);
  const [historyOpen, setHistoryOpen] = useState(false);
  const histRef = useRef<HTMLDivElement>(null);

  useEffect(() => setName(props.name), [props.name]);
  useEffect(() => {
    if (!historyOpen) return;
    const onDoc = (e: MouseEvent) => {
      if (histRef.current && !histRef.current.contains(e.target as Node)) setHistoryOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, [historyOpen]);

  const commit = () => {
    const trimmed = name.trim();
    if (trimmed && trimmed !== props.name) props.onNameCommit(trimmed);
    else setName(props.name);
  };

  return (
    <div className="z-20 flex h-[52px] shrink-0 items-center gap-3.5 border-b border-line bg-panel px-3.5">
      <button
        onClick={props.onBack}
        className="flex items-center text-muted transition-colors hover:text-fg"
        aria-label="Back to workflows"
      >
        <ChevronLeft size={18} />
      </button>
      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
        }}
        className="w-[220px] rounded border border-transparent bg-transparent px-2 py-[5px] text-[15px] font-semibold text-fg outline-none hover:bg-hover focus:border-brand focus:bg-ink"
      />
      <span className="text-[11px] text-faint">{props.savedLabel}</span>

      <div className="flex-1" />

      <span
        className="flex h-[26px] w-[26px] items-center justify-center rounded-full bg-gradient-to-br from-[#22C55E] to-[#16a34a] text-[10px] font-semibold text-[#06210f]"
        title={props.userName}
      >
        {initials(props.userName)}
      </span>

      <div ref={histRef} className="relative">
        <button
          onClick={() => setHistoryOpen((v) => !v)}
          className="flex rounded-md p-1.5 text-muted transition-colors hover:bg-hover hover:text-fg"
          title="Version history"
        >
          <History size={17} />
        </button>
        {historyOpen && (
          <div className="animate-fadeIn absolute right-0 top-[calc(100%+6px)] z-30 max-h-80 w-72 overflow-auto rounded-lg border border-line bg-card py-1 shadow-[0_16px_40px_rgba(0,0,0,0.5)]">
            <div className="px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.04em] text-faint">
              Version history
            </div>
            {props.versions.length === 0 ? (
              <div className="px-3 py-2 text-[13px] text-faint">No versions yet — save to create one.</div>
            ) : (
              props.versions.map((v) => (
                <div key={v.id} className="border-t border-line/60 px-3 py-2 first:border-0">
                  <div className="text-[13px] font-medium text-fg">v{v.version}</div>
                  <div className="text-[11px] text-faint">
                    {v.changelog || 'Saved'} · {formatDateTime(v.createdAt)}
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      <button
        onClick={props.onSave}
        disabled={props.saving}
        className="flex items-center gap-2 rounded-md border border-line bg-raised px-3.5 py-[7px] text-[13px] font-medium text-fg transition-colors hover:border-line-2 disabled:opacity-70"
      >
        {props.saving && <Spinner size={13} />}
        Save
      </button>

      <button onClick={props.onToggleActive} className="flex items-center gap-2 px-1" title="Toggle active">
        <span className="text-[13px] font-medium text-muted">{props.active ? 'Active' : 'Inactive'}</span>
        <Switch checked={props.active} onChange={props.onToggleActive} />
      </button>

      <button
        onClick={props.onExecute}
        disabled={props.executing}
        className="flex items-center gap-2 rounded-md bg-brand px-[15px] py-[7px] text-[13px] font-semibold text-white shadow-[0_2px_10px_rgba(99,102,241,0.35)] transition-colors hover:bg-brand-600 disabled:opacity-70"
      >
        {props.executing ? <Spinner size={13} /> : <Play size={14} fill="currentColor" />}
        Execute
      </button>

      <button
        onClick={props.onToggleAI}
        className="flex items-center gap-2 rounded-md bg-gradient-to-r from-brand to-violet px-[15px] py-[7px] text-[13px] font-semibold text-white shadow-[0_2px_14px_rgba(139,92,246,0.4)] transition hover:brightness-110"
      >
        <Sparkles size={14} /> Build with AI
      </button>
    </div>
  );
}
