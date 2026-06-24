import { useState } from 'react';
import { Sparkles, X } from 'lucide-react';
import type { Edge, Node } from '@xyflow/react';
import type { AiGeneratedWorkflow } from '@flowforge/types';
import { api } from '../../lib/api';
import { useCanvasStore } from '../../stores/canvasStore';
import { Spinner } from '../ui/Spinner';
import { toast } from '../ui/toast';

interface LogLine {
  text: string;
  color: string;
}

/** Bottom drawer: describe a workflow → stream /ai/build → render generated nodes on the canvas. */
export function AIBuilderDrawer({ onClose }: { onClose: () => void }) {
  const setGraph = useCanvasStore((s) => s.setGraph);
  const [prompt, setPrompt] = useState('');
  const [busy, setBusy] = useState(false);
  const [lines, setLines] = useState<LogLine[]>([]);
  const [reasoning, setReasoning] = useState('');

  const generate = async () => {
    if (!prompt.trim() || busy) return;
    setBusy(true);
    setLines([{ text: '▸ Parsing intent…', color: '#6366F1' }]);
    setReasoning('');
    try {
      await api.ai.buildStream(prompt.trim(), (event) => {
        if (event.type === 'status') {
          setLines((l) => [...l, { text: `▸ ${String(event.message ?? '')}`, color: '#94A3B8' }]);
        } else if (event.type === 'token') {
          setReasoning((r) => r + String(event.value ?? ''));
        } else if (event.type === 'error') {
          setLines((l) => [...l, { text: `✕ ${String(event.message ?? 'failed')}`, color: '#EF4444' }]);
        } else if (event.type === 'workflow') {
          const wf = event.workflow as AiGeneratedWorkflow;
          const nodes: Node[] = (wf.nodes ?? []).map((n, i) => ({
            id: n.id,
            type: 'default',
            position: n.position ?? { x: 60 + i * 220, y: 200 },
            data: { label: n.data?.label ?? n.type, nodeType: n.type, config: n.data?.config ?? {} },
          }));
          const edges: Edge[] = (wf.edges ?? []).map((e) => ({
            id: e.id,
            source: e.source,
            target: e.target,
            sourceHandle: e.sourceHandle ?? undefined,
            targetHandle: e.targetHandle ?? undefined,
            type: 'smoothstep',
            style: { stroke: '#6366F1', strokeWidth: 2 },
          }));
          setGraph(nodes, edges);
          setLines((l) => [
            ...l,
            { text: `✓ Created ${nodes.length} node${nodes.length === 1 ? '' : 's'} and wired connections.`, color: '#22C55E' },
          ]);
        }
      });
    } catch {
      toast.error('AI builder failed. Check that the worker and OpenAI key are configured.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="animate-slideUp absolute inset-x-0 bottom-0 z-30 flex h-[400px] flex-col border-t border-brand/40 bg-panel shadow-[0_-8px_40px_rgba(0,0,0,0.5)]">
      <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
        <span className="flex items-center gap-2 text-sm font-semibold">
          <Sparkles size={15} className="text-violet" /> Build with AI
        </span>
        <button onClick={onClose} className="text-faint transition-colors hover:text-fg" aria-label="Close">
          <X size={18} />
        </button>
      </div>
      <div className="grid min-h-0 flex-1 grid-cols-2">
        <div className="flex flex-col border-r border-line p-5">
          <label className="mb-2 text-xs font-medium text-muted">Describe your workflow</label>
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="When a new user signs up via webhook, fetch their CRM profile, and if they're on the Pro plan, notify the CS team in Slack."
            className="flex-1 resize-none rounded-md border border-line bg-ink p-3 text-[13px] leading-relaxed text-fg outline-none focus:border-brand focus:ring-[3px] focus:ring-brand/[0.12]"
          />
          <button
            onClick={generate}
            disabled={busy || !prompt.trim()}
            className="mt-3 inline-flex items-center gap-2 self-start rounded-md bg-gradient-to-r from-brand to-violet px-[18px] py-2.5 text-[13px] font-semibold text-white shadow-[0_4px_14px_rgba(99,102,241,0.35)] transition hover:brightness-110 disabled:opacity-60"
          >
            {busy && <Spinner size={14} />}
            {busy ? 'Generating…' : 'Generate workflow →'}
          </button>
        </div>
        <div className="overflow-auto p-5 font-mono text-[12.5px] leading-[1.9]">
          {lines.length === 0 && !reasoning ? (
            <div className="text-faint">The build log will stream here…</div>
          ) : (
            lines.map((l, i) => (
              <div key={i} style={{ color: l.color }}>
                {l.text}
              </div>
            ))
          )}
          {reasoning && <div className="mt-2 whitespace-pre-wrap text-muted">{reasoning}</div>}
        </div>
      </div>
    </div>
  );
}
