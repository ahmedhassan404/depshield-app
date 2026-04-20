import type { User } from '@/types';
import { API_ROUTES } from '@/constants/api';
import { fetchJson } from './http';

type AuthResponse = {
  success: boolean;
  message?: string;
  data?: { user?: User; token?: string };
  error?: { code: string; details?: unknown } | string;
};

export async function login(username: string, password: string): Promise<{ user: User; token: string }> {
  const { res, data } = await fetchJson<AuthResponse>(API_ROUTES.auth.login, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ username, password }),
    credentials: 'include',
  });
  if (!res.ok || !data.success || !data.data?.user || !data.data?.token) {
    const msg = typeof data.error === 'string' ? data.error : data.message || 'Login failed';
    throw new Error(msg);
  }
  return { user: data.data.user, token: data.data.token };
}

export async function register(username: string, email: string, password: string): Promise<{ user: User; token: string }> {
  const { res, data } = await fetchJson<AuthResponse>(API_ROUTES.auth.register, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ username, email, password }),
    credentials: 'include',
  });
  if (!res.ok || !data.success || !data.data?.user || !data.data?.token) {
    const msg = typeof data.error === 'string' ? data.error : data.message || 'Registration failed';
    throw new Error(msg);
  }
  return { user: data.data.user, token: data.data.token };
}

export async function me(token: string): Promise<User> {
  const { res, data } = await fetchJson<AuthResponse>(API_ROUTES.auth.me, {
    headers: { authorization: `Bearer ${token}` },
    credentials: 'include',
  });
  if (!res.ok || !data.success || !data.data?.user) {
    const msg = typeof data.error === 'string' ? data.error : data.message || 'Failed to load user';
    throw new Error(msg);
  }
  return data.data.user;
}

export function startOAuth(provider: 'google' | 'github') {
  window.location.href = API_ROUTES.auth.oauth(provider);
}

export async function logout(): Promise<void> {
  // JWT is stored client-side; logout is just client state clear.
  return;
}
