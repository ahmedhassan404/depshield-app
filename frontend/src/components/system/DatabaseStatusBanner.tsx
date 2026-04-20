import { useEffect, useState } from 'react';

type HealthResponse = { database?: { connected?: boolean } };

export function DatabaseStatusBanner() {
  const [dbOk, setDbOk] = useState<boolean | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function poll() {
      try {
        const r = await fetch('/api/health');
        const j = await r.json();
        if (!cancelled) setDbOk(!!j.data?.database?.connected);
      } catch {
        if (!cancelled) setDbOk(false);
      }
    }
    poll();
    const id = window.setInterval(poll, 60_000);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, []);

  if (dbOk !== false) return null;

  return (
    <div
      role="status"
      style={{
        padding: '10px 16px',
        textAlign: 'center',
        fontSize: 13,
        background: 'var(--danger-dim, #3d1f24)',
        color: 'var(--text-1, #eee)',
        borderBottom: '1px solid var(--danger, #c44)',
      }}
    >
      Database unreachable — saving dependency scans may fail until the connection is restored.
    </div>
  );
}
