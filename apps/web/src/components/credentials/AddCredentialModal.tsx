import { useMemo, useState, type FormEvent } from 'react';
import { Dialog } from '../ui/Dialog';
import { Spinner } from '../ui/Spinner';
import { toast } from '../ui/toast';
import { useCreateCredential } from '../../hooks/useCredentials';
import { SERVICES } from './services';

const fieldClass =
  'w-full rounded border border-line bg-ink px-2.5 py-2 text-[13px] text-fg outline-none focus:border-brand';

/** Two-step add-credential modal: pick a service, then fill name + type-specific fields. */
export function AddCredentialModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const create = useCreateCredential();
  const [slug, setSlug] = useState(SERVICES[0].slug);
  const [name, setName] = useState('');
  const [values, setValues] = useState<Record<string, string>>({});

  const service = useMemo(() => SERVICES.find((s) => s.slug === slug) ?? SERVICES[0], [slug]);

  const reset = () => {
    setSlug(SERVICES[0].slug);
    setName('');
    setValues({});
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error('Give this credential a name.');
      return;
    }
    const missing = service.fields.find((f) => !values[f.key]?.trim());
    if (missing) {
      toast.error(`${missing.label} is required.`);
      return;
    }
    create.mutate(
      { name: name.trim(), type: service.authType, nodeType: service.slug, data: { ...values } },
      {
        onSuccess: () => {
          reset();
          onClose();
        },
      },
    );
  };

  return (
    <Dialog open={open} onClose={onClose} title="Add Credential" subtitle="Choose a service to connect" widthClass="w-[520px]">
      <form onSubmit={submit} className="p-5">
        <div className="mb-5 grid grid-cols-3 gap-2.5">
          {SERVICES.map((s) => (
            <button
              key={s.slug}
              type="button"
              onClick={() => {
                setSlug(s.slug);
                setValues({});
              }}
              className="flex flex-col items-center gap-2 rounded-lg border bg-ink p-3.5 transition-colors"
              style={{ borderColor: s.slug === slug ? '#6366F1' : '#1E1E2E' }}
            >
              <span
                className="flex h-[34px] w-[34px] items-center justify-center rounded-lg text-sm font-bold"
                style={{ background: s.bg, color: s.fg }}
              >
                {s.initial}
              </span>
              <span className="text-xs font-medium">{s.label}</span>
            </button>
          ))}
        </div>

        <label className="mb-1.5 block text-xs font-medium text-muted">Credential Name</label>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={`${service.label} — Production`}
          className={`${fieldClass} mb-3.5`}
        />

        {service.fields.map((f) => (
          <div key={f.key} className="mb-3.5">
            <label className="mb-1.5 block text-xs font-medium text-muted">{f.label}</label>
            <input
              type={f.secret ? 'password' : 'text'}
              value={values[f.key] ?? ''}
              onChange={(e) => setValues((v) => ({ ...v, [f.key]: e.target.value }))}
              placeholder={f.placeholder}
              className={`${fieldClass} font-mono`}
            />
          </div>
        ))}

        <div className="mt-2 flex justify-end gap-2.5">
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
            className="flex items-center gap-2 rounded-md bg-brand px-[18px] py-2 text-[13px] font-semibold text-white transition-colors hover:bg-brand-600 disabled:opacity-70"
          >
            {create.isPending && <Spinner size={14} />}
            Save Credential
          </button>
        </div>
      </form>
    </Dialog>
  );
}
