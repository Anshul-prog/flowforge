import type { NodeDataItem } from '@flowforge/types';

/**
 * Runtime context available to `{{ ... }}` expressions in node config fields.
 * `$json` is the *current* item being processed; `$input` exposes the whole
 * incoming item array; `$node` lets an expression reach any named upstream
 * node's output.
 */
export interface ExpressionInputAccessor {
  all: () => Record<string, unknown>[];
  first: () => Record<string, unknown>;
  last: () => Record<string, unknown>;
}

export interface ExpressionNodeRef {
  /** The first item's json from that node's output. */
  json: Record<string, unknown>;
  /** All output items' json from that node. */
  data: Record<string, unknown>[];
}

export interface ExpressionContext {
  $json: Record<string, unknown>;
  $input: ExpressionInputAccessor;
  $node: Record<string, ExpressionNodeRef>;
  $env: Record<string, string>;
  $now: string;
  $today: string;
  $runIndex: number;
  $itemIndex: number;
}

/** Matches each `{{ ... }}` block (non-greedy, spans newlines). */
const EXPR_RE = /\{\{([\s\S]+?)\}\}/g;
/** Matches a string that is *entirely* a single expression. */
const SINGLE_EXPR_RE = /^\s*\{\{([\s\S]+?)\}\}\s*$/;

const CONTEXT_KEYS = ['$json', '$input', '$node', '$env', '$now', '$today', '$runIndex', '$itemIndex'] as const;

function runExpr(code: string, ctx: ExpressionContext): unknown {
  // The Function constructor injects each context key as a named argument, so
  // expressions read like `$json.email` or `$input.all().map(x => x.id)`.
  // eslint-disable-next-line @typescript-eslint/no-implied-eval, no-new-func
  const fn = new Function(...CONTEXT_KEYS, `"use strict"; return ( ${code} );`);
  return fn(
    ctx.$json,
    ctx.$input,
    ctx.$node,
    ctx.$env,
    ctx.$now,
    ctx.$today,
    ctx.$runIndex,
    ctx.$itemIndex,
  );
}

function stringifyValue(value: unknown): string {
  if (value == null) return '';
  return typeof value === 'object' ? JSON.stringify(value) : String(value);
}

/**
 * Evaluates a template string against an expression context.
 *
 * - No `{{ }}` → returned unchanged.
 * - The entire string is a single `{{ expr }}` → returns the **raw value**
 *   (number, object, array, …), not a string.
 * - Mixed text + expressions → returns an interpolated string.
 *
 * Throws an `Error` that includes the offending template if evaluation fails.
 */
export function evaluateExpression(template: string, context: ExpressionContext): unknown {
  if (typeof template !== 'string' || !template.includes('{{')) return template;

  const single = template.match(SINGLE_EXPR_RE);
  if (single) {
    try {
      return runExpr(single[1], context);
    } catch (err) {
      throw new Error(`Expression failed: "${template.trim()}" — ${(err as Error).message}`);
    }
  }

  return template.replace(EXPR_RE, (_match, code: string) => {
    try {
      return stringifyValue(runExpr(code, context));
    } catch (err) {
      throw new Error(`Expression failed: "{{${code}}}" — ${(err as Error).message}`);
    }
  });
}

/**
 * Recursively resolves every string value in a node's config, evaluating any
 * that contain `{{ }}`. Arrays and nested objects are walked; non-string
 * leaves pass through untouched.
 */
export function resolveNodeProperties(
  properties: Record<string, unknown>,
  context: ExpressionContext,
): Record<string, unknown> {
  return resolveValue(properties, context) as Record<string, unknown>;
}

function resolveValue(value: unknown, context: ExpressionContext): unknown {
  if (typeof value === 'string') return evaluateExpression(value, context);
  if (Array.isArray(value)) return value.map((v) => resolveValue(v, context));
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = resolveValue(v, context);
    }
    return out;
  }
  return value;
}

/**
 * Builds an {@link ExpressionContext} for a node about to execute, from its
 * incoming items and the outputs of already-completed upstream nodes (keyed by
 * node name, and additionally by node id for convenience).
 */
export function buildExpressionContext(params: {
  items: NodeDataItem[];
  nodeOutputs?: Record<string, NodeDataItem[]>;
  env?: Record<string, string | undefined>;
  runIndex?: number;
  itemIndex?: number;
}): ExpressionContext {
  const { items, nodeOutputs = {}, env = {}, runIndex = 0, itemIndex = 0 } = params;
  const jsonList = items.map((i) => i.json);

  const $node: Record<string, ExpressionNodeRef> = {};
  for (const [name, outItems] of Object.entries(nodeOutputs)) {
    const data = outItems.map((i) => i.json);
    $node[name] = { json: data[0] ?? {}, data };
  }

  // SECURITY: only expose env vars explicitly marked public. Infrastructure
  // secrets (OPENAI_API_KEY, DATABASE_URL, ENCRYPTION_KEY, JWT_SECRET,
  // REDIS_URL, …) must never be reachable from a workflow expression.
  const cleanEnv: Record<string, string> = {};
  for (const [k, v] of Object.entries(env)) {
    if (k.startsWith('FLOWFORGE_PUBLIC_') && typeof v === 'string') cleanEnv[k] = v;
  }

  const now = new Date();
  return {
    $json: jsonList[itemIndex] ?? jsonList[0] ?? {},
    $input: {
      all: () => jsonList,
      first: () => jsonList[0] ?? {},
      last: () => jsonList[jsonList.length - 1] ?? {},
    },
    $node,
    $env: cleanEnv,
    $now: now.toISOString(),
    $today: now.toISOString().slice(0, 10),
    $runIndex: runIndex,
    $itemIndex: itemIndex,
  };
}
