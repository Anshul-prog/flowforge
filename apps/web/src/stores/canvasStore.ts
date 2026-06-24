import { create } from 'zustand';
import type { Edge, Node, Viewport } from '@xyflow/react';

interface GraphSnapshot {
  nodes: Node[];
  edges: Edge[];
}

interface CanvasState extends GraphSnapshot {
  viewport: Viewport;
  past: GraphSnapshot[];
  future: GraphSnapshot[];
  setNodes: (nodes: Node[]) => void;
  setEdges: (edges: Edge[]) => void;
  setViewport: (viewport: Viewport) => void;
  /** Replaces the graph and pushes the previous state onto the undo stack. */
  setGraph: (nodes: Node[], edges: Edge[]) => void;
  /** Appends a node (with undo support). */
  addNode: (node: Node) => void;
  /** Removes a node and any connected edges (with undo support). */
  removeNode: (id: string) => void;
  /** Shallow-merges a patch into a node's `data` (no undo entry — used for config edits). */
  updateNodeData: (id: string, patch: Record<string, unknown>) => void;
  undo: () => void;
  redo: () => void;
}

const snapshot = (s: GraphSnapshot): GraphSnapshot => ({ nodes: s.nodes, edges: s.edges });

export const useCanvasStore = create<CanvasState>((set) => ({
  nodes: [],
  edges: [],
  viewport: { x: 0, y: 0, zoom: 1 },
  past: [],
  future: [],
  setNodes: (nodes) => set({ nodes }),
  setEdges: (edges) => set({ edges }),
  setViewport: (viewport) => set({ viewport }),
  setGraph: (nodes, edges) => set((s) => ({ nodes, edges, past: [...s.past, snapshot(s)], future: [] })),
  addNode: (node) =>
    set((s) => ({ nodes: [...s.nodes, node], past: [...s.past, snapshot(s)], future: [] })),
  removeNode: (id) =>
    set((s) => ({
      nodes: s.nodes.filter((n) => n.id !== id),
      edges: s.edges.filter((e) => e.source !== id && e.target !== id),
      past: [...s.past, snapshot(s)],
      future: [],
    })),
  updateNodeData: (id, patch) =>
    set((s) => ({
      nodes: s.nodes.map((n) => (n.id === id ? { ...n, data: { ...n.data, ...patch } } : n)),
    })),
  undo: () =>
    set((s) => {
      const previous = s.past[s.past.length - 1];
      if (!previous) return s;
      return {
        nodes: previous.nodes,
        edges: previous.edges,
        past: s.past.slice(0, -1),
        future: [snapshot(s), ...s.future],
      };
    }),
  redo: () =>
    set((s) => {
      const next = s.future[0];
      if (!next) return s;
      return {
        nodes: next.nodes,
        edges: next.edges,
        future: s.future.slice(1),
        past: [...s.past, snapshot(s)],
      };
    }),
}));
