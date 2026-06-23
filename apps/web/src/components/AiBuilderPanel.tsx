import { useState } from 'react';
import type { Edge, Node } from '@xyflow/react';
import { api } from '../lib/api';
import { useCanvasStore } from '../stores/canvasStore';

interface GenNode {
  id: string;
  type: string;
  position?: { x: number; y: number };
  data?: { label?: string };
}
interface GenEdge {
  id: string;
  source: string;
  target: string;
  sourceHandle?: string;
}
interface GenWorkflow {
  name?: string;
  explanation?: string;
  nodes?: GenNode[];
  edges?: GenEdge[];
}

/** Slide-in AI builder: streams /ai/build and progressively renders the generated workflow on the canvas. */
export function AiBuilderPanel({ onClose }: { onClose: () => void }) {
  const setGraph = useCanvasStore((s) => s.setGraph);
  const [prompt, setPrompt] = useState('');
  const [status, setStatus] = useState('');
  const [reasoning, setReasoning] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setBusy(true);
    setStatus('');
    setReasoning('');
    await api.ai.buildStream(prompt, (event) => {
      if (event.type === 'status') setStatus(String(event.message));
      else if (event.type === 'token') setReasoning((r) => r + String(event.value));
      else if (event.type === 'error') setStatus(`Error: ${String(event.message)}`);
      else if (event.type === 'workflow') {
        const wf = event.workflow as GenWorkflow;
        const nodes: Node[] = (wf.nodes ?? []).map((n) => ({
          id: n.id,
          type: 'default',
          position: n.position ?? { x: 0, y: 0 },
          data: { label: n.data?.label ?? n.type, nodeType: n.type },
        }));
        const edges: Edge[] = (wf.edges ?? []).map((e) => ({
          id: e.id,
          source: e.source,
          target: e.target,
          sourceHandle: e.sourceHandle,
        }));
        setGraph(nodes, edges);
        setStatus(`Generated "${wf.name ?? 'workflow'}" — ${nodes.length} nodes`);
      }
    });
    setBusy(false);
  };

  return (
    <div
      style={{
        position: 'absolute',
        top: 0,
        right: 0,
        width: 340,
        height: '100%',
        background: '#fff',
        borderLeft: '1px solid #e2e8f0',
        padding: 12,
        display: 'flex',
        flexDirection: 'column',
        gap: 8,
        fontFamily: 'system-ui, sans-serif',
        zIndex: 10,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center' }}>
        <strong style={{ flex: 1 }}>✨ Build with AI</strong>
        <button onClick={onClose}>×</button>
      </div>
      <textarea
        rows={4}
        value={prompt}
        onChange={(e) => setPrompt(e.target.value)}
        placeholder="Describe what your workflow should do…"
      />
      <button onClick={() => void submit()} disabled={busy || !prompt}>
        {busy ? 'Generating…' : 'Generate'}
      </button>
      {status ? <p style={{ fontSize: 12 }}>{status}</p> : null}
      {reasoning ? (
        <pre style={{ maxHeight: 220, overflow: 'auto', fontSize: 11, background: '#f8fafc', padding: 8 }}>
          {reasoning}
        </pre>
      ) : null}
    </div>
  );
}
