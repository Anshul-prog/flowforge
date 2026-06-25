import { create } from 'zustand';
import type { Edge, Node, Viewport } from '@xyflow/react';

interface CanvasSnapshot {
  nodes: Node[];
  edges: Edge[];
}

const MAX_HISTORY = 50;

interface CanvasState {
  nodes: Node[];
  edges: Edge[];
  viewport: Viewport;
  history: CanvasSnapshot[];
  future: CanvasSnapshot[];

  setNodes: (nodes: Node[]) => void;
  setEdges: (edges: Edge[]) => void;
  setViewport: (viewport: Viewport) => void;
  pushHistory: () => void;
  setGraph: (nodes: Node[], edges: Edge[]) => void;
  addNode: (node: Node) => void;
  removeNode: (id: string) => void;
  addEdge: (edge: Edge) => void;
  removeEdge: (edgeId: string) => void;
  updateNodeData: (id: string, patch: Record<string, unknown>) => void;
  undo: () => void;
  redo: () => void;
}

const snap = (s: { nodes: Node[]; edges: Edge[] }): CanvasSnapshot => ({
  nodes: s.nodes,
  edges: s.edges,
});

export const useCanvasStore = create<CanvasState>((set) => ({
  nodes: [],
  edges: [],
  viewport: { x: 0, y: 0, zoom: 1 },
  history: [],
  future: [],

  setNodes: (nodes) => set({ nodes }),
  setEdges: (edges) => set({ edges }),
  setViewport: (viewport) => set({ viewport }),

  pushHistory: () =>
    set((s) => ({
      history: [...s.history, snap(s)].slice(-MAX_HISTORY),
      future: [],
    })),

  setGraph: (nodes, edges) =>
    set((s) => ({
      nodes,
      edges,
      history: [...s.history, snap(s)].slice(-MAX_HISTORY),
      future: [],
    })),

  addNode: (node) =>
    set((s) => ({
      nodes: [...s.nodes, node],
      history: [...s.history, snap(s)].slice(-MAX_HISTORY),
      future: [],
    })),

  removeNode: (id) =>
    set((s) => ({
      nodes: s.nodes.filter((n) => n.id !== id),
      edges: s.edges.filter((e) => e.source !== id && e.target !== id),
      history: [...s.history, snap(s)].slice(-MAX_HISTORY),
      future: [],
    })),

  addEdge: (edge) =>
    set((s) => ({
      edges: [...s.edges, edge],
      history: [...s.history, snap(s)].slice(-MAX_HISTORY),
      future: [],
    })),

  removeEdge: (edgeId) =>
    set((s) => ({
      edges: s.edges.filter((e) => e.id !== edgeId),
      history: [...s.history, snap(s)].slice(-MAX_HISTORY),
      future: [],
    })),

  updateNodeData: (id, patch) =>
    set((s) => ({
      nodes: s.nodes.map((n) =>
        n.id === id ? { ...n, data: { ...n.data, ...patch } } : n,
      ),
    })),

  undo: () =>
    set((s) => {
      const prev = s.history[s.history.length - 1];
      if (!prev) return s;
      return {
        nodes: prev.nodes,
        edges: prev.edges,
        history: s.history.slice(0, -1),
        future: [snap(s), ...s.future],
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
        history: [...s.history, snap(s)].slice(-MAX_HISTORY),
      };
    }),
}));
