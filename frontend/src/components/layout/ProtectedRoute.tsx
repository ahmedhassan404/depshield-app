import { Navigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '@/store/auth.store';
import type { ReactNode } from 'react';
export function ProtectedRoute({ children }: { children: ReactNode }) {
  const location = useLocation();
  const { isAuthenticated, hasHydrated } = useAuthStore();

  if (!hasHydrated) return null;

  return isAuthenticated ? <>{children}</> : <Navigate to="/login" replace state={{ from: location }} />;
}
