import { useMemo, useState } from 'react';
import { NodeToolbar, Position } from '@xyflow/react';
import { Check, Copy } from 'lucide-react';
import { statusStyle } from '../../lib/nodeMeta';
import { formatDuration } from '../../lib/format';

export interface InspectorItem {
  json: Record<string, unknown>;
}

export interface NodeRunView {
  nodeName: string;
  nodeType: string;
  status: string;
  durationMs?: number | null;
  input: InspectorItem[];
  output: InspectorItem[];
}

type Tab = 'input' | 'output' | 'schema';
type View = 'table' | 'json';

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/** Escapes first, then wraps JSON tokens in spans — safe against injection. */
function jsonToHtml(value: unknown): string {
  let json: string;
  try {
    json = JSON.stringify(value, null, 2) ?? 'null';
  } catch {
    json = String(value);
  }
  return escapeHtml(json).replace(
    /("(\\u[a-fA-F0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)/g,
    (match) => {
      let cls = 'ff-num';
      if (/^"/.test(match)) cls = /:$/.test(match) ? 'ff-key' : 'ff-str';
      else if (/true|false/.test(match)) cls = 'ff-bool';
      else if (/null/.test(match)) cls = 'ff-null';
      return `<span class="${cls}">${match}</span>`;
    },
  );
}

function typeOf(v: unknown): string {
  if (v === null) return 'null';
  if (Array.isArray(v)) return 'array';
  return typeof v;
}

/** Inline panel attached below a node showing its last-run input/output/schema. Moves with the node. */
export function NodeDataInspector({ nodeId, run }: { nodeId: string; run: NodeRunView }) {
  const [tab, setTab] = useState<Tab>('output');
  const [view, setView] = useState<View>('json');
  const [copied, setCopied] = useState(false);

  const items = tab === 'input' ? run.input : run.output;
  const ss = statusStyle(run.status);

  const columns = useMemo(() => {
    const keys = new Set<string>();
    for (const it of items) for (const k of Object.keys(it.json ?? {})) keys.add(k);
    return [...keys];
  }, [items]);

  const schema = useMemo(() => {
    const first = items[0]?.json ?? {};
    return Object.entries(first).map(([k, v]) => ({ key: k, type: typeOf(v) }));
  }, [items]);

  const copy = () => {
    const text = JSON.stringify(items.map((i) => i.json), null, 2);
    void navigator.clipboard?.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <NodeToolbar nodeId={nodeId} position={Position.Bottom} isVisible offset={14} align="start">
      <div className="w-[440px] overflow-hidden rounded-lg border border-line bg-card shadow-[0_12px_40px_rgba(0,0,0,0.55)]">
        {/* Header */}
        <div className="flex items-center gap-2.5 border-b border-line px-3.5 py-2.5">
          <span className="truncate text-[13px] font-semibold text-fg">{run.nodeName}</span>
          <span
            className={`h-2 w-2 shrink-0 rounded-full ${ss.pulse ? 'animate-glowPulse' : ''}`}
            style={{ background: ss.color }}
          />
          <span className="text-[12px] font-medium" style={{ color: ss.color }}>
            {ss.label}
          </span>
          <span className="ml-auto font-mono text-[11px] text-faint">{formatDuration(run.durationMs)}</span>
        </div>

        {/* Tabs + view toggle */}
        <div className="flex items-center justify-between border-b border-line px-2 pt-1.5">
          <div className="flex gap-0.5">
            {(['input', 'output', 'schema'] as Tab[]).map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`-mb-px border-b-2 px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.04em] transition-colors ${
                  tab === t ? 'border-brand text-fg' : 'border-transparent text-faint hover:text-muted'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
          {tab !== 'schema' && (
            <div className="flex items-center gap-1 pb-1">
              {(['table', 'json'] as View[]).map((v) => (
                <button
                  key={v}
                  onClick={() => setView(v)}
                  className={`rounded px-2 py-0.5 text-[10.5px] font-medium uppercase transition-colors ${
                    view === v ? 'bg-raised text-fg' : 'text-faint hover:text-muted'
                  }`}
                >
                  {v}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Body */}
        <div className="max-h-[280px] overflow-auto p-3">
          {items.length === 0 ? (
            <div className="py-6 text-center text-[12px] text-faint">No data.</div>
          ) : tab === 'schema' ? (
            <div className="flex flex-col gap-1">
              {schema.map((f) => (
                <div key={f.key} className="flex items-center justify-between rounded bg-ink px-2.5 py-1.5">
                  <span className="font-mono text-[12px] text-[#c7d2fe]">{f.key}</span>
                  <span className="text-[11px] text-faint">{f.type}</span>
                </div>
              ))}
              {schema.length === 0 && <div className="py-4 text-center text-[12px] text-faint">No fields.</div>}
            </div>
          ) : view === 'table' ? (
            <div className="overflow-auto">
              <table className="w-full border-collapse text-[12px]">
                <thead>
                  <tr>
                    <th className="border-b border-line px-2 py-1 text-left text-[10px] font-semibold uppercase text-faint">
                      #
                    </th>
                    {columns.map((c) => (
                      <th
                        key={c}
                        className="border-b border-line px-2 py-1 text-left text-[10px] font-semibold uppercase text-faint"
                      >
                        {c}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {items.map((it, i) => (
                    <tr key={i}>
                      <td className="border-b border-line/60 px-2 py-1 font-mono text-faint">{i}</td>
                      {columns.map((c) => {
                        const v = it.json?.[c];
                        return (
                          <td key={c} className="border-b border-line/60 px-2 py-1 font-mono text-muted">
                            {v == null ? '—' : typeof v === 'object' ? JSON.stringify(v) : String(v)}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <pre
              className="ff-json m-0 whitespace-pre-wrap break-words font-mono text-[12px] leading-relaxed"
              dangerouslySetInnerHTML={{ __html: jsonToHtml(items.map((i) => i.json)) }}
            />
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-line px-3.5 py-2">
          <span className="text-[11px] text-faint">
            {items.length} item{items.length === 1 ? '' : 's'}
          </span>
          <button
            onClick={copy}
            className="flex items-center gap-1.5 rounded px-2 py-1 text-[11px] font-medium text-muted transition-colors hover:bg-hover hover:text-fg"
          >
            {copied ? <Check size={12} /> : <Copy size={12} />}
            {copied ? 'Copied' : 'Copy JSON'}
          </button>
        </div>
      </div>
    </NodeToolbar>
  );
}
