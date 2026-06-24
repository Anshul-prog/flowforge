import { Handle, Position, type NodeProps } from '@xyflow/react';
import type { NodeCategory } from '@flowforge/types';
import { bucketStyle, iconForType, statusStyle } from '../../lib/nodeMeta';

export interface CanvasNodeData {
  label?: string;
  nodeType?: string;
  category?: NodeCategory;
  status?: string;
  [key: string]: unknown;
}

function pretty(type: string): string {
  return type.replace(/-/g, ' ');
}

/** Single workflow node card — colored left border per bucket, icon, label, live status dot. */
export function CustomNode({ data, selected }: NodeProps) {
  const d = data as CanvasNodeData;
  const type = d.nodeType ?? '';
  const bs = bucketStyle(type, d.category);
  const ss = statusStyle(d.status);
  const Icon = iconForType(type);
  const handleStyle = {
    width: 11,
    height: 11,
    background: '#0A0A0F',
    border: `2px solid ${bs.color}`,
  };

  return (
    <div
      className="relative w-[162px] rounded-lg border bg-card px-3 py-2.5"
      style={{
        borderColor: '#1E1E2E',
        borderLeft: `3px solid ${bs.color}`,
        boxShadow: selected
          ? `0 0 0 1.5px ${bs.color}, 0 0 22px ${bs.color}55`
          : '0 4px 14px rgba(0,0,0,0.4)',
      }}
    >
      <Handle type="target" position={Position.Left} style={handleStyle} />
      <div className="mb-1.5 flex items-center gap-2.5">
        <span
          className="flex h-6 w-6 items-center justify-center rounded-md"
          style={{ background: bs.iconBg, color: bs.iconColor }}
        >
          <Icon size={14} />
        </span>
        <span
          className="truncate text-[11px] font-semibold uppercase tracking-[0.03em]"
          style={{ color: bs.iconColor }}
        >
          {type ? pretty(type) : 'Node'}
        </span>
        <span
          className={`ml-auto h-2 w-2 shrink-0 rounded-full ${ss.pulse ? 'animate-glowPulse' : ''}`}
          style={{ background: ss.color, boxShadow: d.status ? `0 0 8px ${ss.color}` : undefined }}
        />
      </div>
      <div className="truncate text-[13px] font-medium text-fg">{d.label || pretty(type) || 'Untitled'}</div>
      <Handle type="source" position={Position.Right} style={handleStyle} />
    </div>
  );
}
