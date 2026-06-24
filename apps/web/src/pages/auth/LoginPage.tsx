import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, ApiError } from '../../lib/api';
import { useAuthStore } from '../../stores/authStore';
import { toast } from '../../components/ui/toast';
import { Spinner } from '../../components/ui/Spinner';
import { AuthShell, inputClass, labelClass } from './AuthShell';

export function LoginPage() {
  const login = useAuthStore((s) => s.login);
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      toast.error('Enter your email and password.');
      return;
    }
    setBusy(true);
    try {
      await login(email.trim(), password);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Could not sign in.');
    } finally {
      setBusy(false);
    }
  };

  const forgot = async () => {
    if (!email.trim()) {
      toast.info('Enter your email first, then tap “Forgot password”.');
      return;
    }
    try {
      await api.auth.forgotPassword(email.trim());
    } catch {
      /* response is intentionally uniform */
    }
    toast.success('If that email exists, a reset link is on its way.');
  };

  return (
    <AuthShell
      footer={
        <>
          Don&apos;t have an account?{' '}
          <Link to="/auth/register" className="font-medium text-brand hover:text-brand-400">
            Register
          </Link>
        </>
      }
    >
      <h1 className="mb-1 text-lg font-semibold">Welcome back</h1>
      <p className="mb-[22px] text-[13px] text-muted">Sign in to your workspace to continue</p>
      <form onSubmit={submit}>
        <label className={labelClass}>Email</label>
        <input
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@company.com"
          className={`${inputClass} mb-4`}
        />
        <div className="mb-1.5 flex items-center justify-between">
          <label className="text-xs font-medium text-muted">Password</label>
          <button
            type="button"
            onClick={forgot}
            className="text-xs text-brand transition-colors hover:text-brand-400"
          >
            Forgot password?
          </button>
        </div>
        <input
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="••••••••"
          className={`${inputClass} mb-[22px]`}
        />
        <button
          type="submit"
          disabled={busy}
          className="flex w-full items-center justify-center gap-2 rounded-md bg-brand py-2.5 text-sm font-semibold text-white shadow-[0_4px_14px_rgba(99,102,241,0.35)] transition-colors hover:bg-brand-600 disabled:opacity-70"
        >
          {busy && <Spinner size={15} />}
          {busy ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
    </AuthShell>
  );
}
