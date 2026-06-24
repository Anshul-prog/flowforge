import { Sparkles } from 'lucide-react';
import type { AiDiagnosisResult } from '@flowforge/types';

const SECTIONS: { key: keyof AiDiagnosisResult; label: string; color: string }[] = [
  { key: 'diagnosis', label: 'What went wrong', color: '#EF4444' },
  { key: 'rootCause', label: 'Root cause', color: '#F59E0B' },
  { key: 'fix', label: 'Fix', color: '#22C55E' },
  { key: 'prevention', label: 'Prevention', color: '#3B82F6' },
];

/** The four-section AI diagnosis panel shown for failed nodes. */
export function AIDiagnosisCard({ result }: { result: AiDiagnosisResult }) {
  return (
    <div
      className="rounded-lg border border-brand/30 p-4"
      style={{ background: 'linear-gradient(160deg, rgba(99,102,241,0.08), rgba(139,92,246,0.04))' }}
    >
      <div className="mb-3.5 flex items-center gap-2 text-[13px] font-semibold text-brand-300">
        <Sparkles size={14} /> AI Diagnosis
      </div>
      <div className="flex flex-col gap-3.5">
        {SECTIONS.map((s) => (
          <div key={s.key}>
            <div
              className="mb-1 text-[11px] font-semibold uppercase tracking-[0.04em]"
              style={{ color: s.color }}
            >
              {s.label}
            </div>
            <div className="text-[13px] leading-relaxed text-[#cbd5e1]">{result[s.key]}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
