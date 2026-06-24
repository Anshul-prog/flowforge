import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ApiError } from '../../lib/api';
import { useAuthStore } from '../../stores/authStore';
import { toast } from '../../components/ui/toast';
import { Spinner } from '../../components/ui/Spinner';
import { AuthShell, inputClass, labelClass } from './AuthShell';

export function RegisterPage() {
  const register = useAuthStore((s) => s.register);
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [orgName, setOrgName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !orgName.trim() || !email.trim() || !password) {
      toast.error('Please fill in every field.');
      return;
    }
    if (password.length < 8) {
      toast.error('Password must be at least 8 characters.');
      return;
    }
    setBusy(true);
    try {
      await register({ name: name.trim(), orgName: orgName.trim(), email: email.trim(), password });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Could not create your account.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell
      footer={
        <>
          Already have an account?{' '}
          <Link to="/auth/login" className="font-medium text-brand hover:text-brand-400">
            Sign in
          </Link>
        </>
      }
    >
      <h1 className="mb-1 text-lg font-semibold">Create your workspace</h1>
      <p className="mb-[22px] text-[13px] text-muted">Start automating in a couple of minutes</p>
      <form onSubmit={submit}>
        <label className={labelClass}>Your name</label>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Alex Chen"
          className={`${inputClass} mb-4`}
        />
        <label className={labelClass}>Organization name</label>
        <input
          value={orgName}
          onChange={(e) => setOrgName(e.target.value)}
          placeholder="Acme Inc"
          className={`${inputClass} mb-4`}
        />
        <label className={labelClass}>Email</label>
        <input
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@company.com"
          className={`${inputClass} mb-4`}
        />
        <label className={labelClass}>Password</label>
        <input
          type="password"
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="At least 8 characters"
          className={`${inputClass} mb-[22px]`}
        />
        <button
          type="submit"
          disabled={busy}
          className="flex w-full items-center justify-center gap-2 rounded-md bg-brand py-2.5 text-sm font-semibold text-white shadow-[0_4px_14px_rgba(99,102,241,0.35)] transition-colors hover:bg-brand-600 disabled:opacity-70"
        >
          {busy && <Spinner size={15} />}
          {busy ? 'Creating…' : 'Create account'}
        </button>
      </form>
    </AuthShell>
  );
}
