import {
  AlignLeft,
  ArrowUpDown,
  Bot,
  Box,
  Calculator,
  CheckCircle2,
  CircleDot,
  Clock,
  Cloud,
  Code2,
  CreditCard,
  Database,
  FileSearch,
  FileText,
  Filter,
  FolderSearch,
  GitBranch,
  GitFork,
  GitMerge,
  GitPullRequest,
  Globe,
  HardDrive,
  Hourglass,
  Layers,
  LayoutGrid,
  Mail,
  MailOpen,
  MessageCircle,
  MessageSquare,
  Octagon,
  Pencil,
  PenTool,
  Play,
  PlayCircle,
  Repeat,
  Send,
  ShoppingBag,
  Sparkles,
  Table,
  Tag,
  Terminal,
  Timer,
  Users,
  Wand2,
  Webhook,
  Zap,
  type LucideIcon,
  AlertTriangle,
} from 'lucide-react';
import type { NodeCategory } from '@flowforge/types';

// ── Category colors for canvas node borders ─────────────────────────────────
export const CATEGORY_COLORS: Record<string, string> = {
  trigger:       '#3B82F6',
  action:        '#22C55E',
  logic:         '#F59E0B',
  transform:     '#EC4899',
  code:          '#A855F7',
  ai:            '#6366F1',
  communication: '#22C55E',
  data:          '#14B8A6',
  flow:          '#F59E0B',
};

// ── Picker groups (9 categories for the sidebar) ────────────────────────────
export type PickerGroup =
  | 'triggers'
  | 'communication'
  | 'data-storage'
  | 'productivity'
  | 'crm-sales'
  | 'logic-flow'
  | 'data-transform'
  | 'code'
  | 'ai';

export interface PickerGroupStyle {
  label: string;
  color: string;
  iconBg: string;
}

export const PICKER_GROUPS: Record<PickerGroup, PickerGroupStyle> = {
  'triggers':       { label: 'Triggers',       color: '#3B82F6', iconBg: 'rgba(59,130,246,0.15)' },
  'communication':  { label: 'Communication',  color: '#22C55E', iconBg: 'rgba(34,197,94,0.15)' },
  'data-storage':   { label: 'Data & Storage',  color: '#14B8A6', iconBg: 'rgba(20,184,166,0.15)' },
  'productivity':   { label: 'Productivity',   color: '#3B82F6', iconBg: 'rgba(59,130,246,0.15)' },
  'crm-sales':      { label: 'CRM & Sales',    color: '#EC4899', iconBg: 'rgba(236,72,153,0.15)' },
  'logic-flow':     { label: 'Logic & Flow',   color: '#F59E0B', iconBg: 'rgba(245,158,11,0.15)' },
  'data-transform': { label: 'Data Transform', color: '#EC4899', iconBg: 'rgba(236,72,153,0.15)' },
  'code':           { label: 'Code',           color: '#A855F7', iconBg: 'rgba(168,85,247,0.15)' },
  'ai':             { label: 'AI',             color: '#6366F1', iconBg: 'rgba(99,102,241,0.15)' },
};

export const PICKER_GROUP_ORDER: PickerGroup[] = [
  'triggers',
  'communication',
  'data-storage',
  'productivity',
  'crm-sales',
  'logic-flow',
  'data-transform',
  'code',
  'ai',
];

const TYPE_TO_PICKER_GROUP: Record<string, PickerGroup> = {
  'webhook-trigger': 'triggers',
  'cron-trigger': 'triggers',
  'manual-trigger': 'triggers',
  'email-trigger': 'triggers',
  'form-trigger': 'triggers',
  'error-trigger': 'triggers',
  'file-watch-trigger': 'triggers',
  'send-email': 'communication',
  'slack-message': 'communication',
  'gmail-send': 'communication',
  'gmail-read': 'communication',
  'discord-message': 'communication',
  'microsoft-teams': 'communication',
  'http-request': 'data-storage',
  'postgres-query': 'data-storage',
  'mysql-query': 'data-storage',
  'mongodb-operation': 'data-storage',
  'redis-get-set': 'data-storage',
  'google-sheets-read': 'data-storage',
  'google-sheets-write': 'data-storage',
  'airtable-operation': 'data-storage',
  'notion-page': 'productivity',
  'notion-database': 'productivity',
  'github-issue': 'productivity',
  'github-pr': 'productivity',
  'jira-issue': 'productivity',
  'linear-issue': 'productivity',
  'trello-card': 'productivity',
  'asana-task': 'productivity',
  'hubspot-contact': 'crm-sales',
  'hubspot-deal': 'crm-sales',
  'salesforce-record': 'crm-sales',
  'pipedrive-deal': 'crm-sales',
  'stripe-payment': 'crm-sales',
  'shopify-order': 'crm-sales',
  'if-condition': 'logic-flow',
  merge: 'logic-flow',
  switch: 'logic-flow',
  'loop-over-items': 'logic-flow',
  'split-in-batches': 'logic-flow',
  wait: 'logic-flow',
  'stop-and-error': 'logic-flow',
  'execute-workflow': 'logic-flow',
  filter: 'logic-flow',
  delay: 'logic-flow',
  'set-data': 'data-transform',
  'edit-fields': 'data-transform',
  aggregate: 'data-transform',
  'split-out': 'data-transform',
  sort: 'data-transform',
  'remove-duplicates': 'data-transform',
  summarize: 'data-transform',
  'code-js': 'code',
  'code-python': 'code',
  'ai-agent': 'ai',
  'ai-transform': 'ai',
  'openai-chat': 'ai',
  'classify-text': 'ai',
  'extract-data': 'ai',
  'summarize-text': 'ai',
};

const CATEGORY_TO_PICKER_GROUP: Record<string, PickerGroup> = {
  trigger: 'triggers',
  action: 'data-storage',
  communication: 'communication',
  logic: 'logic-flow',
  flow: 'logic-flow',
  transform: 'data-transform',
  data: 'data-storage',
  ai: 'ai',
};

export function pickerGroupFor(type: string, category?: NodeCategory): PickerGroup {
  return TYPE_TO_PICKER_GROUP[type] ?? (category ? CATEGORY_TO_PICKER_GROUP[category] : undefined) ?? 'data-storage';
}

// ── Backward-compatible bucketStyle (used by NodeExecutionRow) ───────────────
export interface BucketStyle {
  label: string;
  color: string;
  iconColor: string;
  iconBg: string;
}

export function bucketStyle(type: string, category?: NodeCategory): BucketStyle {
  const cat = category ?? (type.endsWith('-trigger') ? 'trigger' : 'action');
  const color = CATEGORY_COLORS[cat] ?? '#22C55E';
  return {
    label: String(cat),
    color,
    iconColor: color,
    iconBg: `${color}24`,
  };
}

// ── Icon resolution ─────────────────────────────────────────────────────────
const ICONS: Record<string, LucideIcon> = {
  webhook: Webhook,
  clock: Clock,
  play: Play,
  globe: Globe,
  mail: Mail,
  'mail-open': MailOpen,
  'message-square': MessageSquare,
  'message-circle': MessageCircle,
  timer: Timer,
  'git-branch': GitBranch,
  'git-merge': GitMerge,
  'git-pull-request': GitPullRequest,
  'git-fork': GitFork,
  pencil: Pencil,
  'pen-tool': PenTool,
  code: Code2,
  sparkles: Sparkles,
  zap: Zap,
  send: Send,
  users: Users,
  database: Database,
  'hard-drive': HardDrive,
  table: Table,
  'layout-grid': LayoutGrid,
  'file-text': FileText,
  'file-search': FileSearch,
  'circle-dot': CircleDot,
  layers: Layers,
  'check-circle': CheckCircle2,
  'credit-card': CreditCard,
  'shopping-bag': ShoppingBag,
  cloud: Cloud,
  filter: Filter,
  'folder-search': FolderSearch,
  'alert-triangle': AlertTriangle,
  repeat: Repeat,
  hourglass: Hourglass,
  octagon: Octagon,
  'play-circle': PlayCircle,
  'arrow-up-down': ArrowUpDown,
  calculator: Calculator,
  terminal: Terminal,
  wand: Wand2,
  bot: Bot,
  tag: Tag,
  'align-left': AlignLeft,
};

export function iconFor(name?: string): LucideIcon {
  return (name && ICONS[name]) || Box;
}

const TYPE_ICON: Record<string, string> = {
  'webhook-trigger': 'webhook',
  'cron-trigger': 'clock',
  'manual-trigger': 'play',
  'email-trigger': 'mail-open',
  'form-trigger': 'file-text',
  'error-trigger': 'alert-triangle',
  'file-watch-trigger': 'folder-search',
  'http-request': 'globe',
  'send-email': 'mail',
  'slack-message': 'message-square',
  'gmail-send': 'send',
  'gmail-read': 'mail-open',
  'discord-message': 'message-circle',
  'microsoft-teams': 'users',
  'postgres-query': 'database',
  'mysql-query': 'database',
  'mongodb-operation': 'database',
  'redis-get-set': 'hard-drive',
  'google-sheets-read': 'table',
  'google-sheets-write': 'table',
  'airtable-operation': 'layout-grid',
  'notion-page': 'file-text',
  'notion-database': 'database',
  'github-issue': 'circle-dot',
  'github-pr': 'git-pull-request',
  'jira-issue': 'layers',
  'linear-issue': 'layers',
  'trello-card': 'layout-grid',
  'asana-task': 'check-circle',
  'hubspot-contact': 'users',
  'hubspot-deal': 'credit-card',
  'salesforce-record': 'cloud',
  'pipedrive-deal': 'filter',
  'stripe-payment': 'credit-card',
  'shopify-order': 'shopping-bag',
  delay: 'timer',
  'if-condition': 'git-branch',
  'set-data': 'pencil',
  merge: 'git-merge',
  switch: 'git-branch',
  'loop-over-items': 'repeat',
  'split-in-batches': 'layers',
  wait: 'hourglass',
  'stop-and-error': 'octagon',
  'execute-workflow': 'zap',
  filter: 'filter',
  'edit-fields': 'pen-tool',
  aggregate: 'calculator',
  'split-out': 'git-fork',
  sort: 'arrow-up-down',
  'remove-duplicates': 'layers',
  summarize: 'calculator',
  'code-js': 'code',
  'code-python': 'terminal',
  'ai-agent': 'sparkles',
  'ai-transform': 'wand',
  'openai-chat': 'bot',
  'classify-text': 'tag',
  'extract-data': 'file-search',
  'summarize-text': 'align-left',
};

export function iconForType(type: string): LucideIcon {
  return iconFor(TYPE_ICON[type]);
}

// ── Execution status styling ────────────────────────────────────────────────
export interface StatusStyle {
  label: string;
  color: string;
  bg: string;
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
