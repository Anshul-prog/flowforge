import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';

/** Sidebar + scrollable main content. Wraps every authenticated, non-canvas page. */
export function AppLayout() {
  return (
    <div className="flex h-screen bg-ink">
      <Sidebar />
      <main className="flex-1 overflow-auto">
        <Outlet />
      </main>
    </div>
  );
}
