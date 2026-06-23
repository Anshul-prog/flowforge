import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  applyEdgeChanges,
  applyNodeChanges,
  Background,
  Controls,
  MiniMap,
  ReactFlow,
  type Edge,
  type EdgeChange,
  type Node,
  type NodeChange,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { useQuery } from '@tanstack/react-query';
import type { WorkflowDefinition } from '@flowforge/types';
import { api } from '../lib/api';
import { useCanvasStore } from '../stores/canvasStore';
import { useSocket } from '../hooks/useSocket';
import { useExecution } from '../hooks/useExecution';
import { CanvasNode } from '../components/CanvasNode';
import { AiBuilderPanel } from '../components/AiBuilderPanel';

const nodeTypes = { default: CanvasNode };

export function WorkflowEditPage() {
  const { id } = useParams<{ id: string }>();
  const nodes = useCanvasStore((s) => s.nodes);
  const edges = useCanvasStore((s) => s.edges);
  const setNodes = useCanvasStore((s) => s.setNodes);
  const setEdges = useCanvasStore((s) => s.setEdges);
  const setGraph = useCanvasStore((s) => s.setGraph);

  const socket = useSocket(id);
  const { nodeStatuses, lastEvent } = useExecution(socket);
  const [showAi, setShowAi] = useState(false);

  const { data } = useQuery({ queryKey: ['workflow', id], queryFn: () => api.workflows.get(id as string), enabled: !!id });

  useEffect(() => {
    if (!data?.definition) return;
    const flowNodes: Node[] = data.definition.nodes.map((n) => ({
      id: n.id,
      type: 'default',
      position: n.position,
      data: { label: n.data.label ?? n.type, nodeType: n.type },
    }));
    const flowEdges: Edge[] = data.definition.edges.map((e) => ({
      id: e.id,
      source: e.source,
      target: e.target,
      sourceHandle: e.sourceHandle ?? undefined,
      targetHandle: e.targetHandle ?? undefined,
    }));
    setGraph(flowNodes, flowEdges);
  }, [data, setGraph]);

  const onNodesChange = useCallback(
    (changes: NodeChange[]) => setNodes(applyNodeChanges(changes, useCanvasStore.getState().nodes)),
    [setNodes],
  );
  const onEdgesChange = useCallback(
    (changes: EdgeChange[]) => setEdges(applyEdgeChanges(changes, useCanvasStore.getState().edges)),
    [setEdges],
  );

  const save = async () => {
    if (!id) return;
    const definition = {
      nodes: nodes.map((n) => ({
        id: n.id,
        type: (n.data as { nodeType?: string }).nodeType ?? 'manual-trigger',
        position: n.position,
        data: { label: (n.data as { label?: string }).label ?? '', config: {} },
      })),
      edges: edges.map((e) => ({
        id: e.id,
        source: e.source,
        target: e.target,
        sourceHandle: e.sourceHandle ?? null,
        targetHandle: e.targetHandle ?? null,
      })),
      settings: { timezone: 'UTC', saveExecutionData: true, maxExecutionTimeMs: 300_000 },
    } as WorkflowDefinition;
    await api.workflows.saveVersion(id, { definition });
  };

  const execute = async () => {
    if (id) await api.workflows.execute(id);
  };

  const nodesWithStatus = nodes.map((n) => ({ ...n, data: { ...n.data, status: nodeStatuses[n.id] } }));

  return (
    <div style={{ width: '100vw', height: '100vh', display: 'flex', flexDirection: 'column' }}>
      <div style={{ display: 'flex', gap: 8, padding: 8, borderBottom: '1px solid #e2e8f0', fontFamily: 'system-ui' }}>
        <strong style={{ flex: 1 }}>{data?.name ?? 'Workflow'}</strong>
        <button onClick={() => void save()}>Save version</button>
        <button onClick={() => void execute()}>Execute</button>
        <button onClick={() => setShowAi((v) => !v)}>✨ Build with AI</button>
        {lastEvent ? <span style={{ fontSize: 12, opacity: 0.6 }}>last: {lastEvent.status}</span> : null}
      </div>
      <div style={{ flex: 1, position: 'relative' }}>
        <ReactFlow
          nodes={nodesWithStatus}
          edges={edges}
          nodeTypes={nodeTypes}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          fitView
        >
          <Background />
          <Controls />
          <MiniMap />
        </ReactFlow>
        {showAi ? <AiBuilderPanel onClose={() => setShowAi(false)} /> : null}
      </div>
    </div>
  );
}
