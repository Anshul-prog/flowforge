import { Handle, Position, type NodeProps } from '@xyflow/react';

/** Minimal custom React Flow node: shows node type, name, and live status. No design. */
export function CanvasNode({ data }: NodeProps) {
  const d = data as { label?: string; nodeType?: string; status?: string };
  return (
    <div
      style={{
        padding: 8,
        border: '1px solid #cbd5e1',
        borderRadius: 6,
        background: '#fff',
        minWidth: 150,
        fontFamily: 'system-ui, sans-serif',
      }}
    >
      <Handle type="target" position={Position.Left} />
      <div style={{ fontSize: 11, opacity: 0.55 }}>{d.nodeType ?? 'node'}</div>
      <div style={{ fontWeight: 600, fontSize: 13 }}>{d.label ?? 'Untitled'}</div>
      {d.status ? <div style={{ fontSize: 11, marginTop: 2 }}>● {d.status}</div> : null}
      <Handle type="source" position={Position.Right} />
    </div>
  );
}
