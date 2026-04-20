import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { startOAuth } from '@/services/auth.service';

export function LoginPage() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [email, setEmail] = useState('');
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const { login, register, loading, error } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const ok =
      mode === 'login'
        ? await login(username, password)
        : await register(username, email, password);
    if (ok) {
      const from = (location.state as { from?: Location } | null)?.from;
      navigate(from?.pathname || '/scan', { replace: true });
    }
  }

  const inputStyle = {
    width: '100%', padding: '11px 14px', background: 'var(--bg-3)',
    border: '1px solid var(--border)', borderRadius: 8,
    color: 'var(--text-0)', fontSize: 14, outline: 'none',
    fontFamily: 'var(--font-sans)', transition: 'border-color 0.15s',
  };

  return (
    <div className="animate-in" style={{ width: '100%', maxWidth: 400 }}>
      <div style={{ textAlign: 'center', marginBottom: 36 }}>
        <div style={{ marginBottom: 16 }}>
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" style={{ margin: '0 auto', display: 'block' }}>
            <path d="M12 2L4 6v6c0 5.25 3.5 10.15 8 11.35C16.5 22.15 20 17.25 20 12V6L12 2z"
              fill="var(--accent)" opacity="0.9"/>
            <path d="M9 12l2 2 4-4" stroke="var(--bg-0)" strokeWidth="2" strokeLinecap="round"/>
          </svg>
        </div>
        <h1 style={{ fontSize: 26, fontWeight: 700, color: 'var(--text-0)', fontFamily: 'var(--font-mono)', letterSpacing: '0.05em' }}>
          DEP<span style={{ color: 'var(--accent)' }}>SHIELD</span>
        </h1>
        <p style={{ color: 'var(--text-2)', fontSize: 13, marginTop: 8 }}>
          AI-powered Supply Chain Security Scanner
        </p>
      </div>

      <div className="card" style={{ padding: 28 }}>
        <div style={{ display: 'flex', gap: 10, marginBottom: 14 }}>
          <button type="button" onClick={() => startOAuth('google')} style={{
            flex: 1, padding: '10px 12px', background: 'var(--bg-3)',
            border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-0)',
            fontSize: 13, fontWeight: 600, cursor: 'pointer', fontFamily: 'var(--font-sans)',
          }}>
            Continue with Google
          </button>
          <button type="button" onClick={() => startOAuth('github')} style={{
            flex: 1, padding: '10px 12px', background: 'var(--bg-3)',
            border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-0)',
            fontSize: 13, fontWeight: 600, cursor: 'pointer', fontFamily: 'var(--font-sans)',
          }}>
            Continue with GitHub
          </button>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
          <div style={{ height: 1, background: 'var(--border)', flex: 1 }} />
          <div style={{ fontSize: 11, color: 'var(--text-2)', fontFamily: 'var(--font-mono)' }}>OR</div>
          <div style={{ height: 1, background: 'var(--border)', flex: 1 }} />
        </div>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div>
            <label style={{ fontSize: 11, color: 'var(--text-2)', letterSpacing: '0.08em', fontFamily: 'var(--font-mono)', display: 'block', marginBottom: 6 }}>USERNAME</label>
            <input style={inputStyle} value={username} onChange={e => setUsername(e.target.value)}
              onFocus={e => (e.target.style.borderColor = 'var(--border-bright)')}
              onBlur={e => (e.target.style.borderColor = 'var(--border)')}
              autoComplete="username"/>
          </div>
          {mode === 'register' && (
            <div>
              <label style={{ fontSize: 11, color: 'var(--text-2)', letterSpacing: '0.08em', fontFamily: 'var(--font-mono)', display: 'block', marginBottom: 6 }}>EMAIL</label>
              <input style={inputStyle} value={email} onChange={e => setEmail(e.target.value)}
                onFocus={e => (e.target.style.borderColor = 'var(--border-bright)')}
                onBlur={e => (e.target.style.borderColor = 'var(--border)')}
                autoComplete="email"/>
            </div>
          )}
          <div>
            <label style={{ fontSize: 11, color: 'var(--text-2)', letterSpacing: '0.08em', fontFamily: 'var(--font-mono)', display: 'block', marginBottom: 6 }}>PASSWORD</label>
            <input type="password" style={inputStyle} value={password} onChange={e => setPassword(e.target.value)}
              onFocus={e => (e.target.style.borderColor = 'var(--border-bright)')}
              onBlur={e => (e.target.style.borderColor = 'var(--border)')}
              autoComplete="current-password"/>
          </div>
          {error && (
            <div style={{ padding: '10px 12px', background: 'var(--danger-dim)', border: '1px solid rgba(255,61,109,0.3)', borderRadius: 6, fontSize: 13, color: 'var(--danger)' }}>
              {error}
            </div>
          )}
          <button type="submit" disabled={loading} style={{
            padding: '12px', background: loading ? 'var(--bg-4)' : 'var(--accent)',
            border: 'none', borderRadius: 8, color: loading ? 'var(--text-2)' : 'var(--bg-0)',
            fontSize: 14, fontWeight: 600, cursor: loading ? 'not-allowed' : 'pointer',
            fontFamily: 'var(--font-sans)', transition: 'all 0.2s', marginTop: 4,
            boxShadow: !loading ? '0 0 20px rgba(0,212,255,0.25)' : 'none',
          }}>
            {loading ? 'Working...' : (mode === 'login' ? 'Sign In' : 'Create account')}
          </button>
        </form>
        <div style={{ marginTop: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <button
            type="button"
            onClick={() => setMode(mode === 'login' ? 'register' : 'login')}
            style={{
              background: 'transparent',
              border: 'none',
              padding: 0,
              color: 'var(--accent)',
              cursor: 'pointer',
              fontFamily: 'var(--font-mono)',
              fontSize: 11,
            }}
          >
            {mode === 'login' ? 'Create an account' : 'Back to sign in'}
          </button>
          <div style={{ fontSize: 11, color: 'var(--text-2)', fontFamily: 'var(--font-mono)' }}>
            {mode === 'login' ? 'Use email or username' : 'Password min 6 chars'}
          </div>
        </div>
      </div>
    </div>
  );
}
