/**
 * Socket.io payloads for the `/collab` namespace (real-time canvas + execution
 * streaming). Event name constants keep client and server in sync.
 */

export const CollabEvents = {
  // client -> server
  JoinWorkflow: 'join-workflow',
  LeaveWorkflow: 'leave-workflow',
  NodeUpdate: 'node-update',
  CursorMove: 'cursor-move',
  // server -> client
  UserJoined: 'user-joined',
  UserLeft: 'user-left',
  NodePatched: 'node-patched',
  CursorMoved: 'cursor-moved',
  ExecutionUpdate: 'execution-update',
} as const;

export interface CursorPosition {
  x: number;
  y: number;
}

export interface CollabUser {
  userId: string;
  name: string;
  avatarUrl?: string;
  /** Per-session color assigned for cursor/avatar display. */
  color: string;
}

// ── client -> server ──────────────────────────────────────────────
export interface JoinWorkflowPayload {
  workflowId: string;
}
export interface LeaveWorkflowPayload {
  workflowId: string;
}
export interface NodeUpdatePayload {
  workflowId: string;
  nodeId: string;
  changes: Record<string, unknown>;
}
export interface CursorMovePayload {
  workflowId: string;
  position: CursorPosition;
}

// ── server -> client ──────────────────────────────────────────────
export type UserJoinedPayload = CollabUser;
export interface UserLeftPayload {
  userId: string;
}
export interface NodePatchedPayload {
  nodeId: string;
  changes: Record<string, unknown>;
  userId: string;
}
export interface CursorMovedPayload {
  userId: string;
  position: CursorPosition;
}
