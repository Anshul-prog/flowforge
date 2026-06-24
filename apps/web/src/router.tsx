import { createBrowserRouter, Navigate } from 'react-router-dom';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AppLayout } from './components/layout/AppLayout';
import { LoginPage } from './pages/auth/LoginPage';
import { RegisterPage } from './pages/auth/RegisterPage';
import { DashboardPage } from './pages/DashboardPage';
import { WorkflowListPage } from './pages/WorkflowListPage';
import { WorkflowEditPage } from './pages/WorkflowEditPage';
import { ExecutionsPage } from './pages/ExecutionsPage';
import { ExecutionDetailPage } from './pages/ExecutionDetailPage';
import { CredentialsPage } from './pages/CredentialsPage';
import { SettingsPage } from './pages/SettingsPage';

export const router = createBrowserRouter([
  { path: '/', element: <Navigate to="/dashboard" replace /> },
  { path: '/auth/login', element: <LoginPage /> },
  { path: '/auth/register', element: <RegisterPage /> },
  {
    element: <ProtectedRoute />,
    children: [
      // Full-screen canvas — no sidebar.
      { path: '/workflows/:id/edit', element: <WorkflowEditPage /> },
      // Everything else lives inside the app shell.
      {
        element: <AppLayout />,
        children: [
          { path: '/dashboard', element: <DashboardPage /> },
          { path: '/workflows', element: <WorkflowListPage /> },
          { path: '/executions', element: <ExecutionsPage /> },
          { path: '/executions/:id', element: <ExecutionDetailPage /> },
          { path: '/credentials', element: <CredentialsPage /> },
          { path: '/settings', element: <SettingsPage /> },
        ],
      },
    ],
  },
  { path: '*', element: <Navigate to="/dashboard" replace /> },
]);
