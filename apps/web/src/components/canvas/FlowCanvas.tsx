import { useCallback } from 'react';
import {
  Background,
  BackgroundVariant,
  Controls,
  MiniMap,
  ReactFlow,
  useReactFlow,
  type Connection,
  type Edge,
  type EdgeChange,
  type Node,
  type NodeChange,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { CustomNode } from './CustomNode';
import { useCanvasStore } from '../../stores/canvasStore';
import { NODE_DND_MIME, type NodeDragPayload } from './dnd';

const nodeTypes = { default: CustomNode };

interface FlowCanvasProps {
  nodes: Node[];
  edges: Edge[];
  onNodesChange: (changes: NodeChange[]) => void;
  onEdgesChange: (changes: EdgeChange[]) => void;
  onConnect: (connection: Connection) => void;
  onNodeClick: (id: string) => void;
  onPaneClick: () => void;
}

function rid(): string {
  return globalThis.crypto?.randomUUID?.() ?? `n_${Date.now()}_${Math.random().toString(16).slice(2)}`;
}

/** React Flow wrapper: dark themed, drag-to-add from the picker, draggable nodes + connections. */
export function FlowCanvas({
  nodes,
  edges,
  onNodesChange,
  onEdgesChange,
  onConnect,
  onNodeClick,
  onPaneClick,
}: FlowCanvasProps) {
  const addNode = useCanvasStore((s) => s.addNode);
  const { screenToFlowPosition } = useReactFlow();

  const onDrop = useCallback(
    (event: React.DragEvent) => {
      event.preventDefault();
      const raw = event.dataTransfer.getData(NODE_DND_MIME);
      if (!raw) return;
      let payload: NodeDragPayload;
      try {
        payload = JSON.parse(raw) as NodeDragPayload;
      } catch {
        return;
      }
      const position = screenToFlowPosition({ x: event.clientX, y: event.clientY });
      addNode({
        id: rid(),
        type: 'default',
        position,
        data: { label: payload.label, nodeType: payload.type, category: payload.category, config: {} },
      });
    },
    [addNode, screenToFlowPosition],
  );

  const onDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  }, []);

  return (
    <div
      className="relative h-full w-full"
      style={{ background: '#0A0A0F' }}
      onDrop={onDrop}
      onDragOver={onDragOver}
    >
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onNodeClick={(_e, node) => onNodeClick(node.id)}
        onPaneClick={onPaneClick}
        defaultEdgeOptions={{ type: 'smoothstep', style: { stroke: '#6366F1', strokeWidth: 2 } }}
        proOptions={{ hideAttribution: true }}
        fitView
      >
        <Background variant={BackgroundVariant.Dots} gap={22} size={1.1} color="#1a1a26" />
        <Controls />
        <MiniMap nodeColor={() => '#6366F1'} maskColor="rgba(10,10,15,0.7)" pannable zoomable />
      </ReactFlow>
    </div>
  );
}
