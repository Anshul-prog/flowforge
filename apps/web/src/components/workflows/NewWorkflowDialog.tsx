import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Dialog } from '../ui/Dialog';
import { Spinner } from '../ui/Spinner';
import { toast } from '../ui/toast';
import { useCreateWorkflow } from '../../hooks/useWorkflows';

/** Create-workflow modal: name + description → creates and opens the canvas editor. */
export function NewWorkflowDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const navigate = useNavigate();
  const create = useCreateWorkflow();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error('Give your workflow a name.');
      return;
    }
    create.mutate(
      { name: name.trim(), description: description.trim() || undefined },
      {
        onSuccess: (wf) => {
          setName('');
          setDescription('');
          onClose();
          navigate(`/workflows/${wf.id}/edit`);
        },
      },
    );
  };

  return (
    <Dialog open={open} onClose={onClose} title="New Workflow" subtitle="Name it — you can build the steps next">
      <form onSubmit={submit} className="p-5">
        <label className="mb-1.5 block text-xs font-medium text-muted">Name</label>
        <input
          autoFocus
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Customer Onboarding"
          className="mb-4 w-full rounded border border-line bg-ink px-3 py-2.5 text-sm text-fg outline-none focus:border-brand"
        />
        <label className="mb-1.5 block text-xs font-medium text-muted">Description (optional)</label>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={3}
          placeholder="What does this workflow do?"
          className="mb-5 w-full resize-none rounded border border-line bg-ink px-3 py-2.5 text-sm text-fg outline-none focus:border-brand"
        />
        <div className="flex justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-line bg-raised px-4 py-2 text-[13px] font-medium text-fg transition-colors hover:border-line-2"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={create.isPending}
            className="flex items-center gap-2 rounded-md bg-brand px-4 py-2 text-[13px] font-semibold text-white transition-colors hover:bg-brand-600 disabled:opacity-70"
          >
            {create.isPending && <Spinner size={14} />}
            Create workflow
          </button>
        </div>
      </form>
    </Dialog>
  );
}
