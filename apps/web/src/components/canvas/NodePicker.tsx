import { useMemo, useState, useCallback } from 'react';
import { Search, ChevronRight } from 'lucide-react';
import { useReactFlow } from '@xyflow/react';
import type { SerializableNodeDefinition } from '@flowforge/types';
import { useNodes } from '../../hooks/useNodes';
import { PICKER_GROUP_ORDER, PICKER_GROUPS, pickerGroupFor, iconForType, type PickerGroup } from '../../lib/nodeMeta';
import { NODE_DND_MIME, type NodeDragPayload } from './dnd';
import { useCanvasStore } from '../../stores/canvasStore';
import { Skeleton } from '../ui/Skeleton';

const IMPLEMENTED = new Set([
  'webhook-trigger', 'cron-trigger', 'manual-trigger',
  'http-request', 'send-email', 'slack-message',
  'if-condition', 'switch', 'set-data', 'edit-fields', 'merge', 'filter',
  'sort', 'remove-duplicates', 'aggregate', 'split-out', 'summarize',
  'loop-over-items', 'split-in-batches', 'stop-and-error', 'delay',
  'code-js', 'ai-agent', 'openai-chat', 'ai-transform',
  'classify-text', 'extract-data', 'summarize-text',
]);

function rid(): string {
  return globalThis.crypto?.randomUUID?.() ?? `n_${Date.now()}_${Math.random().toString(16).slice(2)}`;
}

export function NodePicker() {
  const { data, isLoading } = useNodes();
  const [search, setSearch] = useState('');
  const [expanded, setExpanded] = useState<Set<PickerGroup>>(new Set(['triggers']));
  const addNode = useCanvasStore((s) => s.addNode);
  const { getViewport } = useReactFlow();

  const grouped = useMemo(() => {
    const q = search.trim().toLowerCase();
    const map = new Map<PickerGroup, SerializableNodeDefinition[]>();
    for (const node of data ?? []) {
      if (
        q &&
        !node.displayName.toLowerCase().includes(q) &&
        !node.type.toLowerCase().includes(q) &&
        !node.description.toLowerCase().includes(q)
      )
        continue;
      const group = pickerGroupFor(node.type, node.category);
      const list = map.get(group) ?? [];
      list.push(node);
      map.set(group, list);
    }
    return map;
  }, [data, search]);

  const visibleGroups = useMemo(() => {
    if (search.trim()) return new Set(grouped.keys());
    return expanded;
  }, [search, grouped, expanded]);

  const toggleGroup = (group: PickerGroup) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(group)) next.delete(group);
      else next.add(group);
      return next;
    });
  };

  const onDragStart = (e: React.DragEvent, node: SerializableNodeDefinition) => {
    const payload: NodeDragPayload = { type: node.type, label: node.displayName, category: node.category };
    e.dataTransfer.setData(NODE_DND_MIME, JSON.stringify(payload));
    e.dataTransfer.effectAllowed = 'move';
  };

  const onClickAdd = useCallback(
    (node: SerializableNodeDefinition) => {
      const vp = getViewport();
      const cx = (-vp.x + window.innerWidth / 2) / vp.zoom;
      const cy = (-vp.y + window.innerHeight / 2) / vp.zoom;
      addNode({
        id: rid(),
        type: 'default',
        position: { x: cx - 110, y: cy - 40 },
        data: { label: node.displayName, nodeType: node.type, category: node.category, config: {} },
      });
    },
    [addNode, getViewport],
  );

  return (
    <div className="flex w-[260px] shrink-0 flex-col overflow-hidden border-r border-line bg-panel">
      <div className="px-3.5 pb-2.5 pt-3.5">
        <div className="mb-2.5 text-sm font-semibold">Nodes</div>
        <div className="flex items-center gap-2 rounded-lg border border-line bg-ink px-2.5 py-[7px]">
          <Search size={14} className="text-faint" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search nodes..."
            className="w-full bg-transparent text-[13px] text-fg outline-none placeholder:text-faint"
          />
        </div>
      </div>
      <div className="flex-1 overflow-auto pb-3.5 pt-1">
        {isLoading ? (
          [0, 1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="mx-2 mb-2 h-9 w-[calc(100%-16px)]" />)
        ) : (
          PICKER_GROUP_ORDER.filter((g) => grouped.get(g)?.length).map((group) => {
            const items = grouped.get(group)!;
            const style = PICKER_GROUPS[group];
            const isExpanded = visibleGroups.has(group);

            return (
              <div key={group}>
                <button
                  onClick={() => toggleGroup(group)}
                  className="flex w-full items-center gap-2 px-3.5 py-2 text-left transition-colors hover:bg-hover"
                >
                  <ChevronRight
                    size={14}
                    className="text-faint transition-transform duration-150"
                    style={{ transform: isExpanded ? 'rotate(90deg)' : undefined }}
                  />
                  <span className="flex-1 text-[12px] font-semibold uppercase tracking-[0.05em] text-muted">
                    {style.label}
                  </span>
                  <span className="text-[11px] tabular-nums text-faint">{items.length}</span>
                </button>
                {isExpanded && (
                  <div className="px-2 pb-1">
                    {items.map((node) => {
                      const Icon = iconForType(node.type);
                      const isComingSoon = !IMPLEMENTED.has(node.type);
                      return (
                        <div
                          key={node.type}
                          draggable
                          onDragStart={(e) => onDragStart(e, node)}
                          onClick={() => onClickAdd(node)}
                          title={node.description}
                          className="group flex cursor-grab items-center gap-2.5 rounded-md px-2 py-[7px] text-[13px] transition-colors hover:bg-hover active:cursor-grabbing"
                        >
                          <span
                            className="flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full"
                            style={{ background: style.iconBg, color: style.color }}
                          >
                            <Icon size={12} />
                          </span>
                          <span className="flex-1 truncate font-medium text-fg">{node.displayName}</span>
                          {isComingSoon && (
                            <span className="rounded bg-line px-1.5 py-0.5 text-[9px] font-semibold uppercase text-faint">
                              Beta
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
