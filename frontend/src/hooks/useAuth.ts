import { useState } from 'react';
import { useAuthStore } from '@/store/auth.store';
import { login as loginService, logout as logoutService, register as registerService, me as meService } from '@/services/auth.service';

export function useAuth() {
  const { user, isAuthenticated, setAuth, clearAuth } = useAuthStore();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function login(username: string, password: string) {
    setLoading(true); setError(null);
    try {
      const result = await loginService(username, password);
      setAuth(result.user, result.token);
      return true;
    } catch (e) {
      setError((e as Error).message);
      return false;
    } finally { setLoading(false); }
  }

  async function register(username: string, email: string, password: string) {
    setLoading(true); setError(null);
    try {
      const result = await registerService(username, email, password);
      setAuth(result.user, result.token);
      return true;
    } catch (e) {
      setError((e as Error).message);
      return false;
    } finally { setLoading(false); }
  }

  async function hydrateFromToken(token: string) {
    setLoading(true); setError(null);
    try {
      const u = await meService(token);
      setAuth(u, token);
      return true;
    } catch (e) {
      setError((e as Error).message);
      return false;
    } finally { setLoading(false); }
  }

  async function logout() {
    await logoutService();
    clearAuth();
  }

  return { user, isAuthenticated, loading, error, login, register, hydrateFromToken, logout };
}
