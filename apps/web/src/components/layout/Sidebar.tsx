import { useEffect, useRef, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { Clock, KeyRound, LayoutDashboard, LogOut, Settings, Workflow } from 'lucide-react';
import { useAuthStore } from '../../stores/authStore';
import { initials } from '../../lib/format';
import { Logo } from '../ui/Logo';

const NAV = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/workflows', label: 'Workflows', icon: Workflow },
  { to: '/executions', label: 'Executions', icon: Clock },
  { to: '/credentials', label: 'Credentials', icon: KeyRound },
  { to: '/settings', label: 'Settings', icon: Settings },
];

/** Persistent left navigation. Collapses to icons-only below 1280px (xl). */
export function Sidebar() {
  const user = useAuthStore((s) => s.user);
  const org = useAuthStore((s) => s.org);
  const logout = useAuthStore((s) => s.logout);
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onDoc = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, [menuOpen]);

  const signOut = async () => {
    await logout();
    navigate('/auth/login', { replace: true });
  };

  return (
    <aside className="flex w-[68px] shrink-0 flex-col border-r border-line bg-panel p-3 xl:w-[228px]">
      <div className="flex items-center gap-2.5 px-1 pb-[18px] pt-1 xl:px-2">
        <Logo />
        <span className="hidden text-base font-semibold tracking-tightish xl:inline">FlowForge</span>
      </div>

      <nav className="flex flex-col gap-0.5">
        {NAV.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            title={label}
            className={({ isActive }) =>
              `flex items-center gap-2.5 rounded-md px-2.5 py-2 text-[13px] font-medium transition-colors xl:justify-start ${
                isActive
                  ? 'bg-brand/[0.12] text-fg shadow-[inset_0_0_0_1px_rgba(99,102,241,0.25)]'
                  : 'text-muted hover:bg-hover hover:text-fg'
              } justify-center`
            }
          >
            <Icon size={16} className="shrink-0" />
            <span className="hidden xl:inline">{label}</span>
          </NavLink>
        ))}
      </nav>

      <div ref={menuRef} className="relative mt-auto border-t border-line pt-3">
        {menuOpen && (
          <div className="animate-fadeIn absolute bottom-[calc(100%+8px)] left-0 right-0 overflow-hidden rounded-lg border border-line bg-card py-1 shadow-[0_16px_40px_rgba(0,0,0,0.5)]">
            <button
              onClick={signOut}
              className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-[13px] text-fg transition-colors hover:bg-hover"
            >
              <LogOut size={15} /> Sign out
            </button>
          </div>
        )}
        <button
          onClick={() => setMenuOpen((v) => !v)}
          className="flex w-full items-center gap-2.5 rounded-md p-1 transition-colors hover:bg-hover xl:justify-start justify-center"
          title={user?.name ?? 'Account'}
        >
          <span className="flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#22C55E] to-[#16a34a] text-xs font-semibold text-[#06210f]">
            {initials(user?.name)}
          </span>
          <div className="hidden min-w-0 flex-1 text-left xl:block">
            <div className="truncate text-[13px] font-medium text-fg">{user?.name ?? 'Account'}</div>
            <div className="truncate text-[11px] text-faint">
              {org ? `${org.name} · ${titleCase(org.role)}` : '—'}
            </div>
          </div>
        </button>
      </div>
    </aside>
  );
}

function titleCase(role: string): string {
  return role.charAt(0).toUpperCase() + role.slice(1).toLowerCase();
}
