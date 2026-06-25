import { useEffect, useMemo, useRef, useState } from 'react';
import { Braces, Type } from 'lucide-react';

export interface ExprVar {
  /** Shown in the dropdown, e.g. `$json.email`. */
  label: string;
  /** Inserted into the `{{ }}`, e.g. `$json.email`. */
  insert: string;
  /** Section heading, e.g. "Current item" / "HTTP Request". */
  group: string;
  hint?: string;
}

interface ExpressionInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  multiline?: boolean;
  variables?: ExprVar[];
  /** First input item of this node from the last run — used to preview resolved values. */
  sample?: Record<string, unknown> | null;
  /** Upstream node name -> first output item, for `$node[...]` previews. */
  nodeSamples?: Record<string, Record<string, unknown>>;
}

const SEG_RE = /(\{\{[\s\S]*?\}\})/g;

function previewExpr(
  expr: string,
  sample: Record<string, unknown>,
  nodeSamples: Record<string, Record<string, unknown>>,
): { ok: boolean; text: string } {
  try {
    const $node: Record<string, { json: unknown; data: unknown[] }> = {};
    for (const [k, v] of Object.entries(nodeSamples)) $node[k] = { json: v, data: [v] };
    const now = new Date();
    // eslint-disable-next-line @typescript-eslint/no-implied-eval, no-new-func
    const fn = new Function('$json', '$node', '$now', '$today', '$env', `return ( ${expr} );`);
    const val = fn(sample, $node, now.toISOString(), now.toISOString().slice(0, 10), {});
    const text = val == null ? '∅' : typeof val === 'object' ? JSON.stringify(val) : String(val);
    return { ok: true, text };
  } catch (err) {
    return { ok: false, text: (err as Error).message };
  }
}

/**
 * Text field that accepts `{{ expression }}` values. Toggles between a plain
 * "fixed value" input and an "expression mode" (dark monospace) field with a
 * `{{`-triggered variable autocomplete and a live resolved-value preview.
 */
export function ExpressionInput({
  value,
  onChange,
  placeholder,
  multiline,
  variables = [],
  sample,
  nodeSamples = {},
}: ExpressionInputProps) {
  const hasExpr = typeof value === 'string' && value.includes('{{');
  const [exprMode, setExprMode] = useState(hasExpr);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const ref = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    if (hasExpr) setExprMode(true);
  }, [hasExpr]);

  // Open the autocomplete when the caret sits inside an unclosed `{{`.
  const updateAutocomplete = () => {
    const el = ref.current;
    if (!el) return;
    const caret = el.selectionStart ?? value.length;
    const before = value.slice(0, caret);
    const open2 = before.lastIndexOf('{{');
    const close2 = before.lastIndexOf('}}');
    if (open2 !== -1 && open2 > close2) {
      setOpen(true);
      setQuery(before.slice(open2 + 2).trim().toLowerCase());
    } else {
      setOpen(false);
    }
  };

  const applyVar = (v: ExprVar) => {
    const el = ref.current;
    const caret = el?.selectionStart ?? value.length;
    const before = value.slice(0, caret);
    const after = value.slice(caret);
    const open2 = before.lastIndexOf('{{');
    let next: string;
    let nextCaret: number;
    if (open2 !== -1 && open2 > before.lastIndexOf('}}')) {
      const head = before.slice(0, open2);
      next = `${head}{{ ${v.insert} }}${after}`;
      nextCaret = head.length + v.insert.length + 6;
    } else {
      next = `${before}{{ ${v.insert} }}${after}`;
      nextCaret = caret + v.insert.length + 6;
    }
    onChange(next);
    setOpen(false);
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(nextCaret, nextCaret);
    });
  };

  const filtered = useMemo(
    () => variables.filter((v) => !query || v.label.toLowerCase().includes(query)),
    [variables, query],
  );

  const grouped = useMemo(() => {
    const m = new Map<string, ExprVar[]>();
    for (const v of filtered) {
      const list = m.get(v.group) ?? [];
      list.push(v);
      m.set(v.group, list);
    }
    return [...m.entries()];
  }, [filtered]);

  const segments = useMemo(() => (value ? value.split(SEG_RE).filter(Boolean) : []), [value]);

  const preview = useMemo(() => {
    if (!hasExpr) return null;
    const s = (sample ?? {}) as Record<string, unknown>;
    const single = value.match(/^\s*\{\{([\s\S]+?)\}\}\s*$/);
    if (single) return previewExpr(single[1], s, nodeSamples);
    let ok = true;
    const text = value.replace(SEG_RE, (block) => {
      const r = previewExpr(block.slice(2, -2), s, nodeSamples);
      if (!r.ok) ok = false;
      return r.text;
    });
    return { ok, text };
  }, [hasExpr, value, sample, nodeSamples]);

  if (!exprMode) {
    return (
      <div className="relative">
        <div className="relative">
          {multiline ? (
            <textarea
              value={value ?? ''}
              onChange={(e) => onChange(e.target.value)}
              placeholder={placeholder}
              rows={3}
              className="w-full resize-y rounded border border-line bg-ink px-2.5 py-2 pr-8 text-[13px] text-fg outline-none focus:border-brand"
            />
          ) : (
            <input
              value={value ?? ''}
              onChange={(e) => onChange(e.target.value)}
              placeholder={placeholder}
              className="w-full rounded border border-line bg-ink px-2.5 py-2 pr-8 text-[13px] text-fg outline-none focus:border-brand"
            />
          )}
          <button
            type="button"
            onClick={() => setExprMode(true)}
            title="Switch to expression mode"
            className="absolute right-1.5 top-1.5 rounded p-1 text-faint transition-colors hover:bg-hover hover:text-brand"
          >
            <Braces size={14} />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="relative">
      <div className="relative">
        <textarea
          ref={ref}
          value={value ?? ''}
          onChange={(e) => {
            onChange(e.target.value);
            updateAutocomplete();
          }}
          onKeyUp={updateAutocomplete}
          onClick={updateAutocomplete}
          onBlur={() => setTimeout(() => setOpen(false), 120)}
          placeholder={placeholder ?? 'Type {{ to insert a variable…'}
          rows={multiline ? 3 : 2}
          spellCheck={false}
          className="w-full resize-y rounded border border-brand/50 bg-[#0b0b14] px-2.5 py-2 pr-8 font-mono text-[12.5px] leading-relaxed text-[#c7d2fe] outline-none focus:border-brand"
        />
        <button
          type="button"
          onClick={() => setExprMode(false)}
          title="Switch to fixed value"
          className="absolute right-1.5 top-1.5 rounded p-1 text-brand transition-colors hover:bg-hover"
        >
          <Type size={14} />
        </button>

        {open && filtered.length > 0 && (
          <div className="absolute left-0 right-0 top-full z-30 mt-1 max-h-56 overflow-auto rounded-md border border-line bg-card shadow-[0_8px_30px_rgba(0,0,0,0.5)]">
            {grouped.map(([group, vars]) => (
              <div key={group}>
                <div className="px-2.5 pb-1 pt-2 text-[10px] font-semibold uppercase tracking-[0.05em] text-faint">
                  {group}
                </div>
                {vars.map((v) => (
                  <button
                    key={v.label}
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      applyVar(v);
                    }}
                    className="flex w-full items-center justify-between gap-2 px-2.5 py-1.5 text-left text-[12.5px] transition-colors hover:bg-hover"
                  >
                    <span className="font-mono text-[#c7d2fe]">{v.label}</span>
                    {v.hint && <span className="truncate text-[11px] text-faint">{v.hint}</span>}
                  </button>
                ))}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Highlighted template + resolved preview */}
      {hasExpr && (
        <div className="mt-1.5 space-y-1">
          <div className="break-words font-mono text-[11px] leading-relaxed">
            {segments.map((seg, i) =>
              seg.startsWith('{{') && seg.endsWith('}}') ? (
                <span key={i} className="rounded bg-brand/15 px-0.5 text-brand">
                  {seg}
                </span>
              ) : (
                <span key={i} className="text-faint">
                  {seg}
                </span>
              ),
            )}
          </div>
          {preview && (
            <div className="flex items-start gap-1.5 text-[11px]">
              <span className="text-faint">→</span>
              <span className={preview.ok ? 'text-emerald-300/90' : 'text-[#f87171]'}>
                {preview.text}
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
