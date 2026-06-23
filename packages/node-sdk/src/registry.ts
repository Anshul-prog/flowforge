import type { NodeDefinition, SerializableNodeDefinition } from '@flowforge/types';
import { allNodes } from './nodes';

const registry = new Map<string, NodeDefinition>(allNodes.map((node) => [node.type, node]));

export function getNode(type: string): NodeDefinition | undefined {
  return registry.get(type);
}

export function hasNode(type: string): boolean {
  return registry.has(type);
}

export function listNodes(): NodeDefinition[] {
  return [...registry.values()];
}

/** JSON-safe node definitions (no `execute`) for the API, canvas, and AI builder. */
export function listSerializableNodes(): SerializableNodeDefinition[] {
  return listNodes().map((n) => ({
    type: n.type,
    displayName: n.displayName,
    description: n.description,
    icon: n.icon,
    color: n.color,
    category: n.category,
    credentials: n.credentials,
    inputs: n.inputs,
    outputs: n.outputs,
    properties: n.properties,
  }));
}
