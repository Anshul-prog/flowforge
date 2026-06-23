import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../lib/api';

export function WorkflowNewPage() {
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const workflow = await api.workflows.create({ name });
      navigate(`/workflows/${workflow.id}/edit`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div style={{ padding: 24, fontFamily: 'system-ui, sans-serif' }}>
      <h1 style={{ fontSize: 22, fontWeight: 700 }}>New workflow</h1>
      <form onSubmit={submit} style={{ display: 'flex', gap: 8, marginTop: 12 }}>
        <input placeholder="Workflow name" value={name} onChange={(e) => setName(e.target.value)} />
        <button type="submit" disabled={busy || !name}>
          {busy ? 'Creating…' : 'Create'}
        </button>
      </form>
    </div>
  );
}
