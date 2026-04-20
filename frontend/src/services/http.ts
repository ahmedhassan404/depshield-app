import { useAuthStore } from '@/store/auth.store';

type JsonValue = unknown;

export async function readJson<T = JsonValue>(res: Response): Promise<T> {
  const data = await res.json().catch(() => ({}));
  return data as T;
}

/** Merge Bearer token from the auth store when present (for protected API routes). */
export function withAuthHeaders(init?: RequestInit): RequestInit {
  const token = useAuthStore.getState().token;
  if (!token) return init || {};
  const headers = new Headers(init?.headers);
  if (!headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  return { ...init, headers, credentials: init?.credentials ?? 'include' };
}

export async function fetchJson<T>(
  input: RequestInfo | URL,
  init?: RequestInit
): Promise<{ res: Response; data: T }> {
  const res = await fetch(input, withAuthHeaders(init));
  const data = await readJson<T>(res);
  return { res, data };
}
