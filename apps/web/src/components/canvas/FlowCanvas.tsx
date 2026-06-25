import { useCallback } from 'react';
import {
  Controls,
  MiniMap,
  ReactFlow,
  MarkerType,
  useReactFlow,
  type Connection,
  type Edge,
  type EdgeChange,
  type Node,
  type NodeChange,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { CustomNode } from './CustomNode';
import { CustomEdge } from './CustomEdge';
import { NodeDataInspector, type NodeRunView } from './NodeDataInspector';
import { useCanvasStore } from '../../stores/canvasStore';
import { NODE_DND_MIME, type NodeDragPayload } from './dnd';

const nodeTypes = { default: CustomNode };
const edgeTypes = { default: CustomEdge, smoothstep: CustomEdge };

interface FlowCanvasProps {
  nodes: Node[];
  edges: Edge[];
  onNodesChange: (changes: NodeChange[]) => void;
  onEdgesChange: (changes: EdgeChange[]) => void;
  onConnect: (connection: Connection) => void;
  onNodeClick: (id: string) => void;
  onPaneClick: () => void;
  /** When set, an inline data inspector is attached below this node. */
  inspectorNodeId?: string | null;
  inspectorRun?: NodeRunView | null;
}

function rid(): string {
  return globalThis.crypto?.randomUUID?.() ?? `n_${Date.now()}_${Math.random().toString(16).slice(2)}`;
}

export function FlowCanvas({
  nodes,
  edges,
  onNodesChange,
  onEdgesChange,
  onConnect,
  onNodeClick,
  onPaneClick,
  inspectorNodeId,
  inspectorRun,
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
      style={{
        background: '#0D0D14',
        backgroundImage: 'radial-gradient(circle, #ffffff12 1px, transparent 1px)',
        backgroundSize: '24px 24px',
      }}
      onDrop={onDrop}
      onDragOver={onDragOver}
    >
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onNodeClick={(_e, node) => onNodeClick(node.id)}
        onPaneClick={onPaneClick}
        connectionLineStyle={{ stroke: '#6366f1', strokeWidth: 2 }}
        defaultEdgeOptions={{
          type: 'smoothstep',
          animated: true,
          style: { stroke: '#6366f1', strokeWidth: 2 },
          markerEnd: { type: MarkerType.ArrowClosed, color: '#6366f1' },
        }}
        snapToGrid
        snapGrid={[16, 16]}
        fitView
        proOptions={{ hideAttribution: true }}
      >
        <Controls />
        <MiniMap nodeColor={() => '#6366F1'} maskColor="rgba(10,10,15,0.7)" pannable zoomable />
        {inspectorNodeId && inspectorRun && (
          <NodeDataInspector nodeId={inspectorNodeId} run={inspectorRun} />
        )}
      </ReactFlow>
    </div>
  );
}
