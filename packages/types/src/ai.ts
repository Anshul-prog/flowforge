import type { FlowEdge, FlowNode } from './workflow';

/**
 * Request/response shapes for the AI endpoints (builder, diagnosis,
 * suggestions). The builder streams progress over SSE; these describe the
 * final structured payloads.
 */

export interface AiBuildRequest {
  prompt: string;
}

export interface AiGeneratedWorkflow {
  name: string;
  description?: string;
  nodes: FlowNode[];
  edges: FlowEdge[];
  /** Plain-English rationale shown to the user as nodes are generated. */
  explanation: string;
}

export interface AiDiagnosisRequest {
  executionId: string;
}

export interface AiDiagnosisResult {
  diagnosis: string;
  rootCause: string;
  fix: string;
  prevention: string;
}

export interface AiSuggestNextRequest {
  currentNodes: FlowNode[];
  lastNodeType: string;
}

export interface AiNodeSuggestion {
  type: string;
  reason: string;
}

export interface AiSuggestNextResult {
  suggestions: AiNodeSuggestion[];
}
