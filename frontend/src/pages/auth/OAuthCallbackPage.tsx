import { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';

function readTokenFromHash(): string | null {
  const h = typeof window !== 'undefined' ? window.location.hash : '';
  if (!h.startsWith('#token=')) return null;
  return decodeURIComponent(h.slice('#token='.length));
}

export function OAuthCallbackPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { hydrateFromToken } = useAuth();

  useEffect(() => {
    const token = readTokenFromHash() || params.get('token');
    if (!token) {
      navigate('/login', { replace: true });
      return;
    }
    if (typeof window !== 'undefined' && window.history.replaceState) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
    hydrateFromToken(token).then((ok) => {
      navigate(ok ? '/scan' : '/login', { replace: true });
    });
  }, [params, navigate, hydrateFromToken]);

  return (
    <div className="card" style={{ padding: 20, maxWidth: 520, margin: '24px auto' }}>
      <div style={{ fontFamily: 'var(--font-mono)', color: 'var(--text-1)', fontSize: 13 }}>
        Completing sign-in...
      </div>
    </div>
  );
}
