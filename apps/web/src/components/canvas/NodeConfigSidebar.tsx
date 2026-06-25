import { X } from 'lucide-react';
import type { NodeProperty } from '@flowforge/types';
import { useCanvasStore } from '../../stores/canvasStore';
import { useNodeDefinition } from '../../hooks/useNodes';
import { useCredentials } from '../../hooks/useCredentials';
import { Switch } from '../ui/Switch';
import { Skeleton } from '../ui/Skeleton';
import { ExpressionInput, type ExprVar } from './ExpressionInput';
import type { CanvasNodeData } from './CustomNode';

const fieldClass =
  'w-full rounded border border-line bg-ink px-2.5 py-2 text-[13px] text-fg outline-none focus:border-brand';

export interface ExprHelpers {
  variables: ExprVar[];
  /** This node's input (first item) from the last run, for previews. */
  sample?: Record<string, unknown> | null;
  /** Upstream node name -> first output item, for $node previews. */
  nodeSamples?: Record<string, Record<string, unknown>>;
}

/** Right panel: renders a form from the selected node's property schema and writes edits to the store. */
export function NodeConfigSidebar({
  nodeId,
  onClose,
  expr,
}: {
  nodeId: string;
  onClose: () => void;
  expr?: ExprHelpers;
}) {
  const node = useCanvasStore((s) => s.nodes.find((n) => n.id === nodeId));
  const updateNodeData = useCanvasStore((s) => s.updateNodeData);
  const data = (node?.data ?? {}) as CanvasNodeData;
  const nodeType = data.nodeType;
  const { data: def, isLoading } = useNodeDefinition(nodeType);
  const { data: credentials } = useCredentials();

  if (!node) return null;

  const config = (data.config as Record<string, unknown> | undefined) ?? {};
  const setConfig = (name: string, value: unknown) =>
    updateNodeData(nodeId, { config: { ...config, [name]: value } });

  return (
    <div className="z-10 flex w-[300px] shrink-0 flex-col border-l border-line bg-panel">
      <div className="flex items-center justify-between border-b border-line px-4 py-3.5">
        <span className="text-sm font-semibold">Configure Node</span>
        <button onClick={onClose} className="text-faint transition-colors hover:text-fg" aria-label="Close">
          <X size={16} />
        </button>
      </div>

      <div className="flex-1 overflow-auto p-4">
        <label className="mb-1.5 block text-[11px] font-semibold text-muted">Node Name</label>
        <input
          value={(data.label as string) ?? ''}
          onChange={(e) => updateNodeData(nodeId, { label: e.target.value })}
          className={`${fieldClass} mb-4`}
        />

        {isLoading ? (
          <>
            <Skeleton className="mb-3 h-9 w-full" />
            <Skeleton className="mb-3 h-9 w-full" />
            <Skeleton className="h-20 w-full" />
          </>
        ) : !def ? (
          <p className="text-[13px] text-faint">No configuration available for this node type.</p>
        ) : (
          <>
            {def.properties.map((prop) => (
              <PropertyField
                key={prop.name}
                prop={prop}
                value={config[prop.name] ?? prop.default}
                onChange={(v) => setConfig(prop.name, v)}
                expr={expr}
              />
            ))}

            {def.credentials && def.credentials.length > 0 && (
              <div className="mb-4">
                <label className="mb-1.5 block text-xs font-medium text-muted">Credential</label>
                <select
                  value={(data.credentialId as string) ?? ''}
                  onChange={(e) => updateNodeData(nodeId, { credentialId: e.target.value || undefined })}
                  className={fieldClass}
                >
                  <option value="">None</option>
                  {(credentials ?? []).map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {def.properties.length === 0 && (
              <p className="text-[13px] text-faint">This node has no settings.</p>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function PropertyField({
  prop,
  value,
  onChange,
  expr,
}: {
  prop: NodeProperty;
  value: unknown;
  onChange: (value: unknown) => void;
  expr?: ExprHelpers;
}) {
  const label = (
    <label className="mb-1.5 block text-xs font-medium text-muted">
      {prop.displayName}
      {prop.required && <span className="ml-1 text-[#EF4444]">*</span>}
    </label>
  );

  if (prop.type === 'boolean') {
    return (
      <div className="mb-4 flex items-center justify-between">
        <label className="text-xs font-medium text-muted">{prop.displayName}</label>
        <Switch checked={Boolean(value)} onChange={(v) => onChange(v)} onColor="#6366F1" />
      </div>
    );
  }

  if (prop.type === 'select' || prop.type === 'multiselect') {
    return (
      <div className="mb-4">
        {label}
        <select
          value={String(value ?? '')}
          onChange={(e) => onChange(e.target.value)}
          className={fieldClass}
        >
          <option value="">Select…</option>
          {(prop.options ?? []).map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </div>
    );
  }

  if (prop.type === 'json' || prop.type === 'code') {
    return (
      <div className="mb-4">
        {label}
        <textarea
          value={typeof value === 'string' ? value : value == null ? '' : JSON.stringify(value, null, 2)}
          onChange={(e) => onChange(e.target.value)}
          rows={prop.type === 'code' ? 6 : 4}
          placeholder={prop.placeholder}
          className={`${fieldClass} resize-y font-mono text-[12px] leading-relaxed`}
        />
        {prop.description && <p className="mt-1.5 text-[11px] text-faint">{prop.description}</p>}
      </div>
    );
  }

  if (prop.type === 'number') {
    return (
      <div className="mb-4">
        {label}
        <input
          type="number"
          value={value == null ? '' : String(value)}
          onChange={(e) => onChange(Number(e.target.value))}
          placeholder={prop.placeholder}
          className={fieldClass}
        />
        {prop.description && <p className="mt-1.5 text-[11px] text-faint">{prop.description}</p>}
      </div>
    );
  }

  // string + expression fields accept dynamic {{ }} expressions.
  return (
    <div className="mb-4">
      {label}
      <ExpressionInput
        value={typeof value === 'string' ? value : value == null ? '' : String(value)}
        onChange={(v) => onChange(v)}
        placeholder={prop.placeholder}
        multiline={prop.type === 'expression'}
        variables={expr?.variables ?? []}
        sample={expr?.sample}
        nodeSamples={expr?.nodeSamples}
      />
      {prop.description && <p className="mt-1.5 text-[11px] text-faint">{prop.description}</p>}
    </div>
  );
}
