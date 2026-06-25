import { memo } from 'react';
import { Handle, Position, type NodeProps } from '@xyflow/react';
import type { NodeCategory } from '@flowforge/types';
import { CATEGORY_COLORS, iconForType } from '../../lib/nodeMeta';

export interface CanvasNodeData {
  label?: string;
  nodeType?: string;
  category?: NodeCategory;
  status?: string;
  [key: string]: unknown;
}

const STATUS_COLORS: Record<string, string> = {
  RUNNING: '#3B82F6',
  SUCCESS: '#22C55E',
  ERROR:   '#EF4444',
};

function pretty(type: string): string {
  return type.replace(/-/g, ' ');
}

function resolveCategory(type: string, category?: string): string {
  if (category) return category;
  if (type.endsWith('-trigger')) return 'trigger';
  if (type.startsWith('ai-') || type.startsWith('openai-') || type.startsWith('classify-') || type.startsWith('extract-') || type.startsWith('summarize-')) return 'ai';
  if (type.startsWith('code-')) return 'code';
  return 'action';
}

const HANDLE_BASE: React.CSSProperties = {
  width: 10,
  height: 10,
  background: '#13131F',
  border: '2px solid #374151',
  borderRadius: '50%',
};

export const CustomNode = memo(function CustomNode({ data, selected }: NodeProps) {
  const d = data as CanvasNodeData;
  const type = d.nodeType ?? '';
  const cat = resolveCategory(type, d.category);
  const color = CATEGORY_COLORS[cat] ?? '#22C55E';
  const Icon = iconForType(type);
  const status = d.status;
  const statusColor = status ? (STATUS_COLORS[status] ?? '#475569') : '#475569';
  const isRunning = status === 'RUNNING';

  // Live execution status drives the node's border + ring; idle nodes show the
  // category accent and (when selected) the indigo focus ring.
  const borderColor =
    status === 'ERROR'
      ? '#EF4444'
      : status === 'SUCCESS'
        ? '#22C55E'
        : status === 'RUNNING'
          ? '#3B82F6'
          : selected
            ? '#6366f1'
            : '#1E1E2E';
  const boxShadow =
    status === 'ERROR'
      ? '0 0 0 2px rgba(239,68,68,0.3), 0 4px 24px rgba(0,0,0,0.4)'
      : status === 'SUCCESS'
        ? '0 0 0 2px rgba(34,197,94,0.25), 0 4px 24px rgba(0,0,0,0.4)'
        : selected
          ? '0 0 0 2px #6366f130, 0 4px 24px rgba(99,102,241,0.3)'
          : '0 4px 24px rgba(0,0,0,0.4)';

  return (
    <div
      className={isRunning ? 'ff-node-running' : undefined}
      style={{
        width: 220,
        minHeight: 80,
        background: '#13131F',
        border: `1px solid ${borderColor}`,
        borderLeft: `3px solid ${color}`,
        borderRadius: 10,
        // While running, the ff-node-running keyframes own box-shadow.
        boxShadow: isRunning ? undefined : boxShadow,
        position: 'relative',
        padding: '12px 14px',
        transition: 'box-shadow 0.2s ease, border-color 0.2s ease',
      }}
    >
      <Handle type="target" position={Position.Left} style={HANDLE_BASE} />

      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
        <span
          style={{
            width: 20,
            height: 20,
            borderRadius: '50%',
            background: `${color}20`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color,
          }}
        >
          <Icon size={12} />
        </span>
        <span
          style={{
            fontSize: 11,
            fontWeight: 600,
            color: '#94A3B8',
            textTransform: 'uppercase',
            letterSpacing: '0.05em',
          }}
        >
          {cat}
        </span>
      </div>

      <div
        style={{
          fontSize: 14,
          fontWeight: 500,
          color: '#FFFFFF',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
          paddingRight: 16,
        }}
      >
        {d.label || pretty(type) || 'Untitled'}
      </div>

      <span
        style={{
          position: 'absolute',
          bottom: 8,
          right: 8,
          width: 8,
          height: 8,
          borderRadius: '50%',
          background: statusColor,
          boxShadow: status ? `0 0 6px ${statusColor}` : undefined,
          animation: isRunning ? 'glowPulse 2s ease-in-out infinite' : undefined,
        }}
      />

      <Handle
        type="source"
        position={Position.Right}
        className="custom-handle-source"
        style={HANDLE_BASE}
      />
    </div>
  );
});
