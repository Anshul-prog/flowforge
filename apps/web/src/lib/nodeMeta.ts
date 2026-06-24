import {
  Box,
  Clock,
  Code2,
  Globe,
  GitBranch,
  GitMerge,
  Mail,
  MessageSquare,
  Pencil,
  Play,
  Sparkles,
  Timer,
  Webhook,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import type { NodeCategory } from '@flowforge/types';

/**
 * Visual buckets for the canvas / node picker. The exported design groups the
 * backend's eight node categories into five colored buckets:
 *   Triggers (purple) · Actions (blue) · Logic (amber) · Code (green) · AI (indigo)
 */
export type NodeBucket = 'trigger' | 'action' | 'logic' | 'code' | 'ai';

export interface BucketStyle {
  label: string;
  /** Border / accent color. */
  color: string;
  /** Icon foreground color (usually = color, lighter for AI). */
  iconColor: string;
  /** Translucent icon background. */
  iconBg: string;
}

export const BUCKET_STYLES: Record<NodeBucket, BucketStyle> = {
  trigger: { label: 'Triggers', color: '#A855F7', iconColor: '#A855F7', iconBg: 'rgba(168,85,247,0.15)' },
  action: { label: 'Actions', color: '#3B82F6', iconColor: '#3B82F6', iconBg: 'rgba(59,130,246,0.15)' },
  logic: { label: 'Logic', color: '#F59E0B', iconColor: '#F59E0B', iconBg: 'rgba(245,158,11,0.15)' },
  code: { label: 'Code', color: '#22C55E', iconColor: '#22C55E', iconBg: 'rgba(34,197,94,0.15)' },
  ai: { label: 'AI', color: '#6366F1', iconColor: '#a5b4fc', iconBg: 'rgba(99,102,241,0.15)' },
};

export const BUCKET_ORDER: NodeBucket[] = ['trigger', 'action', 'logic', 'code', 'ai'];

/** Per-type bucket overrides (the design's exact grouping). */
const TYPE_BUCKET: Record<string, NodeBucket> = {
  'webhook-trigger': 'trigger',
  'cron-trigger': 'trigger',
  'manual-trigger': 'trigger',
  'http-request': 'action',
  'send-email': 'action',
  'slack-message': 'action',
  delay: 'action',
  'if-condition': 'logic',
  'set-data': 'logic',
  merge: 'logic',
  'code-js': 'code',
  'ai-agent': 'ai',
};

/** Fallback bucket for unknown node types, keyed by the backend category. */
const CATEGORY_BUCKET: Record<NodeCategory, NodeBucket> = {
  trigger: 'trigger',
  action: 'action',
  communication: 'action',
  logic: 'logic',
  transform: 'logic',
  flow: 'logic',
  data: 'logic',
  ai: 'ai',
};

export function bucketFor(type: string, category?: NodeCategory): NodeBucket {
  return TYPE_BUCKET[type] ?? (category ? CATEGORY_BUCKET[category] : undefined) ?? 'action';
}

export function bucketStyle(type: string, category?: NodeCategory): BucketStyle {
  return BUCKET_STYLES[bucketFor(type, category)];
}

// ── Lucide icon resolution (backend ships kebab-case icon names) ──────────────
const ICONS: Record<string, LucideIcon> = {
  webhook: Webhook,
  clock: Clock,
  play: Play,
  globe: Globe,
  mail: Mail,
  'message-square': MessageSquare,
  timer: Timer,
  'git-branch': GitBranch,
  'git-merge': GitMerge,
  pencil: Pencil,
  code: Code2,
  sparkles: Sparkles,
  zap: Zap,
};

export function iconFor(name?: string): LucideIcon {
  return (name && ICONS[name]) || Box;
}

/** Kebab icon name per known node type (so the canvas can render icons without the /nodes query). */
const TYPE_ICON: Record<string, string> = {
  'webhook-trigger': 'webhook',
  'cron-trigger': 'clock',
  'manual-trigger': 'play',
  'http-request': 'globe',
  'send-email': 'mail',
  'slack-message': 'message-square',
  delay: 'timer',
  'if-condition': 'git-branch',
  'set-data': 'pencil',
  merge: 'git-merge',
  'code-js': 'code',
  'ai-agent': 'sparkles',
};

export function iconForType(type: string): LucideIcon {
  return iconFor(TYPE_ICON[type]);
}

// ── Execution status styling (shared by badges, rows, canvas dots) ────────────
export interface StatusStyle {
  label: string;
  color: string;
  /** translucent background for pill badges */
  bg: string;
  /** does the dot pulse (running) */
  pulse?: boolean;
}

export const STATUS_STYLES: Record<string, StatusStyle> = {
  SUCCESS: { label: 'Success', color: '#22C55E', bg: 'rgba(34,197,94,0.12)' },
  ERROR: { label: 'Error', color: '#EF4444', bg: 'rgba(239,68,68,0.12)' },
  RUNNING: { label: 'Running', color: '#3B82F6', bg: 'rgba(59,130,246,0.12)', pulse: true },
  PENDING: { label: 'Pending', color: '#94A3B8', bg: 'rgba(148,163,184,0.12)' },
  WAITING: { label: 'Waiting', color: '#F59E0B', bg: 'rgba(245,158,11,0.12)', pulse: true },
  CANCELLED: { label: 'Cancelled', color: '#94A3B8', bg: 'rgba(71,85,105,0.18)' },
};

export function statusStyle(status?: string): StatusStyle {
  return (status && STATUS_STYLES[status]) || { label: 'Idle', color: '#475569', bg: 'rgba(71,85,105,0.18)' };
}
