import { createBrowserRouter, Navigate } from 'react-router-dom';
import { ProtectedRoute } from './components/ProtectedRoute';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { DashboardPage } from './pages/DashboardPage';
import { WorkflowsPage } from './pages/WorkflowsPage';
import { WorkflowNewPage } from './pages/WorkflowNewPage';
import { WorkflowEditPage } from './pages/WorkflowEditPage';
import { WorkflowExecutionsPage } from './pages/WorkflowExecutionsPage';
import { ExecutionsPage } from './pages/ExecutionsPage';
import { CredentialsPage } from './pages/CredentialsPage';
import { SettingsPage } from './pages/SettingsPage';

export const router = createBrowserRouter([
  { path: '/', element: <Navigate to="/dashboard" replace /> },
  { path: '/auth/login', element: <LoginPage /> },
  { path: '/auth/register', element: <RegisterPage /> },
  {
    element: <ProtectedRoute />,
    children: [
      { path: '/dashboard', element: <DashboardPage /> },
      { path: '/workflows', element: <WorkflowsPage /> },
      { path: '/workflows/new', element: <WorkflowNewPage /> },
      { path: '/workflows/:id/edit', element: <WorkflowEditPage /> },
      { path: '/workflows/:id/executions', element: <WorkflowExecutionsPage /> },
      { path: '/executions', element: <ExecutionsPage /> },
      { path: '/credentials', element: <CredentialsPage /> },
      { path: '/settings', element: <SettingsPage /> },
    ],
  },
  { path: '*', element: <Navigate to="/dashboard" replace /> },
]);
