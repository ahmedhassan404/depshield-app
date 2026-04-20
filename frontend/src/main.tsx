import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router-dom';
import { DatabaseStatusBanner } from '@/components/system/DatabaseStatusBanner';
import { ErrorBoundary } from '@/components/system/ErrorBoundary';
import { router } from '@/router/routes';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {/* Q9 FIX: ErrorBoundary prevents white-screen on runtime errors */}
    <ErrorBoundary>
      <DatabaseStatusBanner />
      <RouterProvider router={router} />
    </ErrorBoundary>
  </StrictMode>
);
