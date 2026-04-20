import { createBrowserRouter, Navigate } from 'react-router-dom';
import { ROUTES } from '@/constants/routes';
import { AuthLayout } from '@/components/layout/AuthLayout';
import { ProtectedRoute } from '@/components/layout/ProtectedRoute';
import { PublicRoute } from '@/components/layout/PublicRoute';
import { HomePage } from '@/pages/home/HomePage';
import { LoginPage } from '@/pages/login/LoginPage';
import { OAuthCallbackPage } from '@/pages/auth/OAuthCallbackPage';
import { UploadPage } from '@/pages/upload/UploadPage';
import { DashboardPage } from '@/pages/dashboard/DashboardPage';
import { HistoryPage } from '@/pages/history/HistoryPage';
import { PackageDetailPage } from '@/pages/package-detail/PackageDetailPage';

export const router = createBrowserRouter([
  {
    path: ROUTES.home,
    element: <HomePage />,
  },
  {
    path: ROUTES.login,
    element: (
      <AuthLayout>
        <PublicRoute>
          <LoginPage />
        </PublicRoute>
      </AuthLayout>
    ),
  },
  {
    path: ROUTES.oauthCallback,
    element: (
      <AuthLayout>
        <PublicRoute>
          <OAuthCallbackPage />
        </PublicRoute>
      </AuthLayout>
    ),
  },
  {
    path: ROUTES.scan,
    element: (
      <ProtectedRoute>
        <UploadPage />
      </ProtectedRoute>
    ),
  },
  {
    path: ROUTES.dashboardHistory,
    element: (
      <ProtectedRoute>
        <HistoryPage />
      </ProtectedRoute>
    ),
  },
  {
    path: '/dashboard/:projectId',
    element: (
      <ProtectedRoute>
        <DashboardPage />
      </ProtectedRoute>
    ),
  },
  {
    path: ROUTES.dashboard,
    element: (
      <ProtectedRoute>
        <DashboardPage />
      </ProtectedRoute>
    ),
  },
  {
    path: '/package/:packageName',
    element: (
      <ProtectedRoute>
        <PackageDetailPage />
      </ProtectedRoute>
    ),
  },
  {
    path: '*',
    element: <Navigate to={ROUTES.home} replace />,
  },
]);

