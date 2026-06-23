import { Navigate, Outlet } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';

/** Gate for authenticated routes — redirects to /auth/login when there's no token. */
export function ProtectedRoute() {
  const token = useAuthStore((s) => s.token);
  if (!token) {
    return <Navigate to="/auth/login" replace />;
  }
  return <Outlet />;
}
