import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import type { SerializableNodeDefinition } from '@flowforge/types';
import { useNodes } from '../../hooks/useNodes';
import { BUCKET_ORDER, BUCKET_STYLES, bucketFor, iconForType, type NodeBucket } from '../../lib/nodeMeta';
import { NODE_DND_MIME, type NodeDragPayload } from './dnd';
import { Skeleton } from '../ui/Skeleton';

/** Left panel: searchable, categorized node list. Items are draggable onto the canvas. */
export function NodePicker() {
  const { data, isLoading } = useNodes();
  const [search, setSearch] = useState('');

  const grouped = useMemo(() => {
    const q = search.trim().toLowerCase();
    const map = new Map<NodeBucket, SerializableNodeDefinition[]>();
    for (const node of data ?? []) {
      if (q && !node.displayName.toLowerCase().includes(q) && !node.type.toLowerCase().includes(q)) continue;
      const bucket = bucketFor(node.type, node.category);
      const list = map.get(bucket) ?? [];
      list.push(node);
      map.set(bucket, list);
    }
    return map;
  }, [data, search]);

  const onDragStart = (e: React.DragEvent, node: SerializableNodeDefinition) => {
    const payload: NodeDragPayload = { type: node.type, label: node.displayName, category: node.category };
    e.dataTransfer.setData(NODE_DND_MIME, JSON.stringify(payload));
    e.dataTransfer.effectAllowed = 'move';
  };

  return (
    <div className="flex w-[248px] shrink-0 flex-col overflow-hidden border-r border-line bg-panel">
      <div className="px-3.5 pb-2.5 pt-3.5">
        <div className="mb-2.5 text-sm font-semibold">Nodes</div>
        <div className="flex items-center gap-2 rounded border border-line bg-ink px-2.5 py-[7px]">
          <Search size={14} className="text-faint" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search nodes..."
            className="w-full bg-transparent text-[13px] text-fg outline-none"
          />
        </div>
      </div>
      <div className="flex-1 overflow-auto px-2 pb-3.5 pt-1">
        {isLoading ? (
          [0, 1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="mb-2 h-9 w-full" />)
        ) : (
          BUCKET_ORDER.filter((b) => grouped.get(b)?.length).map((bucket) => (
            <div key={bucket}>
              <div className="px-2 pb-1.5 pt-3 text-[10.5px] font-semibold uppercase tracking-[0.06em] text-faint">
                {BUCKET_STYLES[bucket].label}
              </div>
              {grouped.get(bucket)!.map((node) => {
                const Icon = iconForType(node.type);
                const style = BUCKET_STYLES[bucket];
                return (
                  <div
                    key={node.type}
                    draggable
                    onDragStart={(e) => onDragStart(e, node)}
                    className="flex cursor-grab items-center gap-2.5 rounded-md px-2 py-[7px] text-[13px] transition-colors hover:bg-hover active:cursor-grabbing"
                  >
                    <span
                      className="flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-md"
                      style={{ background: style.iconBg, color: style.iconColor }}
                    >
                      <Icon size={15} />
                    </span>
                    <span className="font-medium">{node.displayName}</span>
                  </div>
                );
              })}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
