import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '@/store/auth.store';

export function PublicRoute({ children }: { children: ReactNode }) {
  const location = useLocation();
  const { isAuthenticated, hasHydrated } = useAuthStore();

  if (!hasHydrated) return null;

  if (isAuthenticated) {
    const from = (location.state as { from?: Location } | null)?.from;
    return <Navigate to={from?.pathname || '/dashboard'} replace />;
  }

  return <>{children}</>;
}

