import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  addEdge as rfAddEdge,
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
import { api, type NodeRun } from '../lib/api';
import { timeAgo } from '../lib/format';
import { useCanvasStore } from '../stores/canvasStore';
import { useSocket } from '../hooks/useSocket';
import { useExecution } from '../hooks/useExecution';
import { useExecutionDetail } from '../hooks/useExecutions';
import { useWorkflow, useSaveVersion, useExecuteWorkflow, useActivateWorkflow, useUpdateWorkflow } from '../hooks/useWorkflows';
import { TopBar } from '../components/layout/TopBar';
import { NodePicker } from '../components/canvas/NodePicker';
import { FlowCanvas } from '../components/canvas/FlowCanvas';
import { NodeConfigSidebar, type ExprHelpers } from '../components/canvas/NodeConfigSidebar';
import type { ExprVar } from '../components/canvas/ExpressionInput';
import type { InspectorItem, NodeRunView } from '../components/canvas/NodeDataInspector';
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

/** Coerces a stored NodeExecution input (NodeDataItem[]) or output (NodeOutput) into inspector items. */
function asItems(value: unknown): InspectorItem[] {
  const pick = (x: unknown): Record<string, unknown> =>
    x && typeof x === 'object' && 'json' in x
      ? ((x as { json: Record<string, unknown> }).json ?? {})
      : x && typeof x === 'object'
        ? (x as Record<string, unknown>)
        : { value: x };
  if (Array.isArray(value)) return value.map((x) => ({ json: pick(x) }));
  if (value && typeof value === 'object') {
    const main = (value as { main?: unknown }).main;
    if (Array.isArray(main)) return main.map((x) => ({ json: pick(x) }));
  }
  return [];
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
  const pushHistory = useCanvasStore((s) => s.pushHistory);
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

  // Full execution data (per-node input/output) — populates the inline inspector
  // and expression previews. Auto-refreshes while the run is in flight.
  const execDetail = useExecutionDetail(executionId);
  const nodeRunsById = useMemo(() => {
    const map: Record<string, NodeRun> = {};
    for (const r of execDetail.data?.nodeRuns ?? []) map[r.nodeId] = r;
    return map;
  }, [execDetail.data]);

  // The data inspector for the currently-selected node (only after a run).
  const inspectorRun: NodeRunView | null = useMemo(() => {
    if (!selectedId) return null;
    const r = nodeRunsById[selectedId];
    if (!r) return null;
    return {
      nodeName: r.nodeName || r.nodeType,
      nodeType: r.nodeType,
      status: nodeStatuses[selectedId] ?? r.status,
      durationMs: r.durationMs,
      input: asItems(r.inputData),
      output: asItems(r.outputData),
    };
  }, [selectedId, nodeRunsById, nodeStatuses]);

  // Expression autocomplete + preview helpers for the config sidebar.
  const exprHelpers: ExprHelpers = useMemo(() => {
    const labelOf = (id: string): string => {
      const n = nodes.find((nn) => nn.id === id);
      const d = (n?.data ?? {}) as CanvasNodeData;
      return (d.label as string) || (d.nodeType as string) || id;
    };
    // All upstream ancestors (backward BFS over edges).
    const ancestors: string[] = [];
    if (selectedId) {
      const seen = new Set<string>();
      const stack = edges.filter((e) => e.target === selectedId).map((e) => e.source);
      while (stack.length) {
        const cur = stack.pop() as string;
        if (seen.has(cur)) continue;
        seen.add(cur);
        ancestors.push(cur);
        for (const e of edges) if (e.target === cur) stack.push(e.source);
      }
    }
    const sample = selectedId ? (asItems(nodeRunsById[selectedId]?.inputData)[0]?.json ?? null) : null;
    const nodeSamples: Record<string, Record<string, unknown>> = {};
    for (const aid of ancestors) {
      const out = asItems(nodeRunsById[aid]?.outputData)[0]?.json;
      if (out) nodeSamples[labelOf(aid)] = out;
    }
    const variables: ExprVar[] = [];
    if (sample && Object.keys(sample).length) {
      for (const k of Object.keys(sample)) {
        variables.push({ label: `$json.${k}`, insert: `$json.${k}`, group: 'Current item' });
      }
    } else {
      variables.push({ label: '$json', insert: '$json', group: 'Current item' });
    }
    for (const aid of ancestors) {
      const name = labelOf(aid);
      variables.push({
        label: `$node["${name}"].json`,
        insert: `$node[${JSON.stringify(name)}].json`,
        group: name,
      });
    }
    variables.push({ label: '$now', insert: '$now', group: 'Context', hint: 'ISO timestamp' });
    variables.push({ label: '$today', insert: '$today', group: 'Context', hint: 'YYYY-MM-DD' });
    return { variables, sample, nodeSamples };
  }, [selectedId, edges, nodes, nodeRunsById]);

  const loadedRef = useRef<string | null>(null);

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
    }));
    setGraph(flowNodes, flowEdges);
  }, [workflow, setGraph]);

  useEffect(() => {
    if (lastEvent && !lastEvent.nodeId) setRunStatus(lastEvent.status);
  }, [lastEvent]);

  const onNodesChange = useCallback(
    (changes: NodeChange[]) => {
      if (changes.some((c) => c.type === 'remove')) pushHistory();
      setNodes(applyNodeChanges(changes, useCanvasStore.getState().nodes));
    },
    [setNodes, pushHistory],
  );

  const onEdgesChange = useCallback(
    (changes: EdgeChange[]) => {
      if (changes.some((c) => c.type === 'remove')) pushHistory();
      setEdges(applyEdgeChanges(changes, useCanvasStore.getState().edges));
    },
    [setEdges, pushHistory],
  );

  const onConnect = useCallback(
    (connection: Connection) => {
      pushHistory();
      setEdges(rfAddEdge(connection, useCanvasStore.getState().edges));
    },
    [setEdges, pushHistory],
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

  const nodesWithStatus: Node[] = nodes.map((n) => ({
    ...n,
    data: { ...n.data, status: nodeStatuses[n.id] ?? nodeRunsById[n.id]?.status },
  }));

  const savedLabel = savedAt ? `Saved ${timeAgo(savedAt)}` : 'Draft — unsaved';

  return (
    <>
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
            inspectorNodeId={selectedId}
            inspectorRun={inspectorRun}
          />
          {selectedId && (
            <NodeConfigSidebar nodeId={selectedId} onClose={() => setSelectedId(null)} expr={exprHelpers} />
          )}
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
