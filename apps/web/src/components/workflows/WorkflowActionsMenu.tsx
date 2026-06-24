import { useState } from 'react';
import { Copy, MoreHorizontal, Trash2 } from 'lucide-react';
import type { WorkflowSummary } from '../../lib/api';
import { DropdownMenu } from '../ui/DropdownMenu';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { useDeleteWorkflow, useDuplicateWorkflow } from '../../hooks/useWorkflows';

/** The "⋯" menu on a workflow card: Duplicate + Delete (with confirm). */
export function WorkflowActionsMenu({ workflow }: { workflow: WorkflowSummary }) {
  const duplicate = useDuplicateWorkflow();
  const remove = useDeleteWorkflow();
  const [confirming, setConfirming] = useState(false);

  return (
    <>
      <DropdownMenu
        trigger={
          <span className="flex h-7 w-7 items-center justify-center rounded-md text-faint transition-colors hover:bg-hover hover:text-fg">
            <MoreHorizontal size={18} />
          </span>
        }
        items={[
          { label: 'Duplicate', icon: Copy, onClick: () => duplicate.mutate(workflow.id) },
          { label: 'Delete', icon: Trash2, danger: true, onClick: () => setConfirming(true) },
        ]}
      />
      <ConfirmDialog
        open={confirming}
        onClose={() => setConfirming(false)}
        onConfirm={() => remove.mutate(workflow.id, { onSuccess: () => setConfirming(false) })}
        title="Delete workflow?"
        message={`“${workflow.name}” and its version history will be removed. This can't be undone.`}
        confirmLabel="Delete"
        danger
        busy={remove.isPending}
      />
    </>
  );
}
