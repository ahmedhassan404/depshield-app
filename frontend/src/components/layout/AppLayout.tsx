import type { ReactNode } from 'react';
import { NavBar } from './NavBar';
export function AppLayout({ children }: { children: ReactNode }) {
  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <NavBar />
      <main className="app-main">
        {children}
      </main>
    </div>
  );
}
