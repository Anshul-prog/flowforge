import { useState } from 'react';
import { AlertTriangle, ChevronDown, ChevronRight } from 'lucide-react';
import type { AiDiagnosisResult } from '@flowforge/types';
import type { NodeRun } from '../../lib/api';
import { api, ApiError } from '../../lib/api';
import { bucketStyle, iconForType } from '../../lib/nodeMeta';
import { formatDuration } from '../../lib/format';
import { ExecutionStatusBadge } from './ExecutionStatusBadge';
import { AIDiagnosisCard } from './AIDiagnosisCard';
import { Spinner } from '../ui/Spinner';
import { toast } from '../ui/toast';

function formatJson(value: unknown): string {
  if (value == null) return '—';
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
}

/** One expandable row in the execution timeline. Error rows can be diagnosed with AI. */
export function NodeExecutionRow({
  run,
  executionId,
  defaultExpanded,
}: {
  run: NodeRun;
  executionId: string;
  defaultExpanded?: boolean;
}) {
  const [open, setOpen] = useState(defaultExpanded ?? run.status === 'ERROR');
  const [diagnosing, setDiagnosing] = useState(false);
  const [diagnosis, setDiagnosis] = useState<AiDiagnosisResult | null>(null);

  const isError = run.status === 'ERROR';
  const bs = bucketStyle(run.nodeType);
  const Icon = iconForType(run.nodeType);

  const diagnose = async () => {
    setDiagnosing(true);
    try {
      setDiagnosis(await api.ai.diagnose(executionId));
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Diagnosis failed.');
    } finally {
      setDiagnosing(false);
    }
  };

  return (
    <div
      className="overflow-hidden rounded-lg border bg-card"
      style={
        isError
          ? { borderColor: 'rgba(239,68,68,0.4)', boxShadow: '0 0 0 1px rgba(239,68,68,0.15)' }
          : { borderColor: '#1E1E2E' }
      }
    >
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center gap-3 px-4 py-3 text-left"
      >
        <span
          className="flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-md"
          style={{ background: bs.iconBg, color: bs.iconColor }}
        >
          <Icon size={16} />
        </span>
        <span className="flex-1 text-sm font-medium">{run.nodeName || run.nodeType}</span>
        <ExecutionStatusBadge status={run.status} />
        <span className="w-[54px] text-right font-mono text-xs text-muted">{formatDuration(run.durationMs)}</span>
        {open ? <ChevronDown size={15} className="text-faint" /> : <ChevronRight size={15} className="text-faint" />}
      </button>

      {open && (
        <div className="border-t border-line p-4">
          {isError && run.errorMessage && (
            <div className="mb-3.5 flex items-start gap-3 rounded-md border border-[rgba(239,68,68,0.25)] bg-[rgba(239,68,68,0.08)] px-3.5 py-3">
              <AlertTriangle size={16} className="mt-0.5 shrink-0 text-[#EF4444]" />
              <div className="font-mono text-[12.5px] leading-relaxed text-muted">{run.errorMessage}</div>
            </div>
          )}

          <div className="mb-3.5 grid grid-cols-1 gap-3 md:grid-cols-2">
            <div>
              <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.04em] text-faint">
                Input Data
              </div>
              <pre className="m-0 max-h-64 overflow-auto rounded-md border border-line bg-ink p-3 font-mono text-[12px] leading-relaxed text-muted">
                {formatJson(run.inputData)}
              </pre>
            </div>
            <div>
              <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.04em] text-faint">
                Output Data
              </div>
              <pre
                className="m-0 max-h-64 overflow-auto rounded-md border bg-ink p-3 font-mono text-[12px] leading-relaxed text-muted"
                style={{ borderColor: isError ? 'rgba(239,68,68,0.25)' : '#1E1E2E' }}
              >
                {formatJson(run.outputData)}
              </pre>
            </div>
          </div>

          {isError &&
            (diagnosis ? (
              <AIDiagnosisCard result={diagnosis} />
            ) : (
              <button
                onClick={diagnose}
                disabled={diagnosing}
                className="flex items-center gap-2 rounded-md bg-gradient-to-r from-brand to-violet px-4 py-2.5 text-[13px] font-semibold text-white shadow-[0_4px_14px_rgba(99,102,241,0.3)] transition hover:brightness-110 disabled:opacity-70"
              >
                {diagnosing ? <Spinner size={14} /> : '✨'} Diagnose with AI
              </button>
            ))}
        </div>
      )}
    </div>
  );
}
