import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  addEdge,
  applyEdgeChanges,
  applyNodeChanges,
  ReactFlowProvider,
  type Connection,
  type Edge,
  type EdgeChange,
  type Node,
  type NodeChange,
} from '@xyflow/react';
import { Monitor } from 'lucide-react';
import type { WorkflowDefinition } from '@flowforge/types';
import { api } from '../lib/api';
import { timeAgo } from '../lib/format';
import { useCanvasStore } from '../stores/canvasStore';
import { useSocket } from '../hooks/useSocket';
import { useExecution } from '../hooks/useExecution';
import { useWorkflow, useSaveVersion, useExecuteWorkflow, useActivateWorkflow, useUpdateWorkflow } from '../hooks/useWorkflows';
import { TopBar } from '../components/layout/TopBar';
import { NodePicker } from '../components/canvas/NodePicker';
import { FlowCanvas } from '../components/canvas/FlowCanvas';
import { NodeConfigSidebar } from '../components/canvas/NodeConfigSidebar';
import { AIBuilderDrawer } from '../components/canvas/AIBuilderDrawer';
import { ExecutionLogDrawer } from '../components/canvas/ExecutionLogDrawer';
import { toast } from '../components/ui/toast';
import type { CanvasNodeData } from '../components/canvas/CustomNode';

function isEditableTarget(): boolean {
  const el = document.activeElement;
  if (!el) return false;
  const tag = el.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || (el as HTMLElement).isContentEditable;
}

function Editor() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const nodes = useCanvasStore((s) => s.nodes);
  const edges = useCanvasStore((s) => s.edges);
  const setNodes = useCanvasStore((s) => s.setNodes);
  const setEdges = useCanvasStore((s) => s.setEdges);
  const setGraph = useCanvasStore((s) => s.setGraph);
  const removeNode = useCanvasStore((s) => s.removeNode);
  const undo = useCanvasStore((s) => s.undo);
  const redo = useCanvasStore((s) => s.redo);

  const { data: workflow } = useWorkflow(id);
  const versions = useQuery({
    queryKey: ['workflow-versions', id],
    queryFn: () => api.workflows.versions(id as string),
    enabled: !!id,
  });
  const saveVersion = useSaveVersion();
  const execute = useExecuteWorkflow();
  const activate = useActivateWorkflow();
  const updateWorkflow = useUpdateWorkflow();

  const socket = useSocket(id);
  const { nodeStatuses, lastEvent, events, reset } = useExecution(socket);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [aiOpen, setAiOpen] = useState(false);
  const [logOpen, setLogOpen] = useState(false);
  const [active, setActive] = useState(false);
  const [savedAt, setSavedAt] = useState<Date | null>(null);
  const [runStatus, setRunStatus] = useState('PENDING');
  const [executionId, setExecutionId] = useState<string | undefined>();

  const loadedRef = useRef<string | null>(null);

  // Load the workflow definition into the canvas once per workflow id.
  useEffect(() => {
    if (!workflow || loadedRef.current === workflow.id) return;
    loadedRef.current = workflow.id;
    setActive(workflow.isActive);
    const def = workflow.definition;
    const flowNodes: Node[] = (def?.nodes ?? []).map((n) => ({
      id: n.id,
      type: 'default',
      position: n.position,
      data: { label: n.data.label ?? n.type, nodeType: n.type, config: n.data.config ?? {}, credentialId: n.data.credentialId },
    }));
    const flowEdges: Edge[] = (def?.edges ?? []).map((e) => ({
      id: e.id,
      source: e.source,
      target: e.target,
      sourceHandle: e.sourceHandle ?? undefined,
      targetHandle: e.targetHandle ?? undefined,
      type: 'smoothstep',
      style: { stroke: '#6366F1', strokeWidth: 2 },
    }));
    setGraph(flowNodes, flowEdges);
  }, [workflow, setGraph]);

  // Track overall execution status from the live feed (events without a nodeId are run-level).
  useEffect(() => {
    if (lastEvent && !lastEvent.nodeId) setRunStatus(lastEvent.status);
  }, [lastEvent]);

  const onNodesChange = useCallback(
    (changes: NodeChange[]) => setNodes(applyNodeChanges(changes, useCanvasStore.getState().nodes)),
    [setNodes],
  );
  const onEdgesChange = useCallback(
    (changes: EdgeChange[]) => setEdges(applyEdgeChanges(changes, useCanvasStore.getState().edges)),
    [setEdges],
  );
  const onConnect = useCallback(
    (connection: Connection) =>
      setEdges(
        addEdge(
          { ...connection, type: 'smoothstep', style: { stroke: '#6366F1', strokeWidth: 2 } },
          useCanvasStore.getState().edges,
        ),
      ),
    [setEdges],
  );

  const buildDefinition = useCallback((): WorkflowDefinition => {
    const current = useCanvasStore.getState();
    return {
      nodes: current.nodes.map((n) => {
        const d = n.data as CanvasNodeData;
        return {
          id: n.id,
          type: (d.nodeType as string) ?? 'manual-trigger',
          position: n.position,
          data: {
            label: (d.label as string) ?? '',
            config: (d.config as Record<string, unknown>) ?? {},
            ...(d.credentialId ? { credentialId: d.credentialId as string } : {}),
          },
        };
      }),
      edges: current.edges.map((e) => ({
        id: e.id,
        source: e.source,
        target: e.target,
        sourceHandle: e.sourceHandle ?? null,
        targetHandle: e.targetHandle ?? null,
      })),
      settings: { timezone: 'UTC', saveExecutionData: true, maxExecutionTimeMs: 300_000 },
    } as WorkflowDefinition;
  }, []);

  const handleSave = useCallback(() => {
    if (!id) return;
    saveVersion.mutate(
      { id, definition: buildDefinition() },
      {
        onSuccess: () => {
          setSavedAt(new Date());
          toast.success('Workflow saved.');
          versions.refetch();
        },
      },
    );
  }, [id, buildDefinition, saveVersion, versions]);

  const handleExecute = useCallback(() => {
    if (!id) return;
    execute.mutate(id, {
      onSuccess: (res) => {
        reset();
        setExecutionId(res.executionId);
        setRunStatus(res.status || 'PENDING');
        setLogOpen(true);
      },
    });
  }, [id, execute, reset]);

  const toggleActive = useCallback(() => {
    if (!id) return;
    const next = !active;
    setActive(next);
    activate.mutate({ id, active: next });
  }, [id, active, activate]);

  const renameWorkflow = useCallback(
    (name: string) => {
      if (id) updateWorkflow.mutate({ id, data: { name } });
    },
    [id, updateWorkflow],
  );

  // Keyboard shortcuts: Ctrl+S save · Delete remove · Ctrl+Z undo · Ctrl+Y / Ctrl+Shift+Z redo.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key.toLowerCase() === 's') {
        e.preventDefault();
        handleSave();
      } else if (mod && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        if (isEditableTarget()) return;
        e.preventDefault();
        undo();
      } else if (mod && (e.key.toLowerCase() === 'y' || (e.key.toLowerCase() === 'z' && e.shiftKey))) {
        if (isEditableTarget()) return;
        e.preventDefault();
        redo();
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && selectedId && !isEditableTarget()) {
        e.preventDefault();
        removeNode(selectedId);
        setSelectedId(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleSave, undo, redo, removeNode, selectedId]);

  // Merge live status onto nodes for coloring.
  const nodesWithStatus: Node[] = nodes.map((n) => ({
    ...n,
    data: { ...n.data, status: nodeStatuses[n.id] },
  }));

  const savedLabel = savedAt ? `Saved ${timeAgo(savedAt)}` : 'Draft — unsaved';

  return (
    <>
      {/* Desktop-only canvas */}
      <div className="hidden h-screen flex-col bg-ink lg:flex">
        <TopBar
          name={workflow?.name ?? 'Workflow'}
          onNameCommit={renameWorkflow}
          savedLabel={savedLabel}
          onSave={handleSave}
          saving={saveVersion.isPending}
          active={active}
          onToggleActive={toggleActive}
          onExecute={handleExecute}
          executing={execute.isPending}
          onToggleAI={() => setAiOpen((v) => !v)}
          onBack={() => navigate('/workflows')}
          versions={versions.data ?? []}
          userName={undefined}
        />
        <div className="relative flex min-h-0 flex-1">
          <NodePicker />
          <FlowCanvas
            nodes={nodesWithStatus}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            onNodeClick={(nodeId) => setSelectedId(nodeId)}
            onPaneClick={() => setSelectedId(null)}
          />
          {selectedId && <NodeConfigSidebar nodeId={selectedId} onClose={() => setSelectedId(null)} />}
          {logOpen && (
            <ExecutionLogDrawer
              status={runStatus}
              events={events}
              executionId={executionId}
              onOpenDetail={executionId ? () => navigate(`/executions/${executionId}`) : undefined}
              onClose={() => setLogOpen(false)}
            />
          )}
          {aiOpen && <AIBuilderDrawer onClose={() => setAiOpen(false)} />}
        </div>
      </div>

      {/* Mobile fallback */}
      <div className="flex h-screen flex-col items-center justify-center gap-3 bg-ink px-8 text-center lg:hidden">
        <Monitor size={32} className="text-faint" />
        <div className="text-base font-semibold">The canvas editor needs a bigger screen</div>
        <p className="max-w-xs text-[13px] text-muted">
          Open FlowForge on a desktop to build and edit workflows on the canvas.
        </p>
        <button
          onClick={() => navigate('/workflows')}
          className="mt-2 rounded-md border border-line bg-raised px-4 py-2 text-[13px] font-medium text-fg"
        >
          Back to workflows
        </button>
      </div>
    </>
  );
}

export function WorkflowEditPage() {
  return (
    <ReactFlowProvider>
      <Editor />
    </ReactFlowProvider>
  );
}
