import { API_ROUTES } from '@/constants/api';
import { fetchJson } from './http';

export type NpmPackageMetadata = {
  name: string;
  version: string;
  description: string;
  author: string;
  license: string;
  dependenciesCount: number;
};

type BackendResponse =
  | { success: true; data?: { metadata: NpmPackageMetadata; cached?: boolean }; metadata?: NpmPackageMetadata; cached?: boolean }
  | { success: false; error?: { code: string; details?: unknown } | string; message?: string };

type CacheEntry = { value: NpmPackageMetadata; storedAt: number };

const inFlight = new Map<string, Promise<NpmPackageMetadata>>();
const memory = new Map<string, CacheEntry>();
const SESSION_KEY = 'depshield:npm-metadata-cache:v1';
const TTL_MS = 30 * 60 * 1000; // 30 minutes

function now() {
  return Date.now();
}

function readSession(): Record<string, CacheEntry> {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, CacheEntry>;
    if (!parsed || typeof parsed !== 'object') return {};
    return parsed;
  } catch {
    return {};
  }
}

function writeSession(all: Record<string, CacheEntry>) {
  try {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(all));
  } catch {
    // ignore quota / privacy mode errors
  }
}

function getCached(key: string): NpmPackageMetadata | null {
  const m = memory.get(key);
  if (m && now() - m.storedAt < TTL_MS) return m.value;

  const session = readSession();
  const s = session[key];
  if (s && now() - s.storedAt < TTL_MS) {
    memory.set(key, s);
    return s.value;
  }
  return null;
}

function setCached(key: string, value: NpmPackageMetadata) {
  const entry: CacheEntry = { value, storedAt: now() };
  memory.set(key, entry);
  const session = readSession();
  session[key] = entry;
  writeSession(session);
}

export async function getNpmPackageMetadata(packageName: string): Promise<NpmPackageMetadata> {
  const key = packageName.trim();
  if (!key) throw new Error('Package name is required');

  const cached = getCached(key);
  if (cached) return cached;

  const existing = inFlight.get(key);
  if (existing) return existing;

  const p = (async () => {
    const { res, data } = await fetchJson<BackendResponse>(API_ROUTES.npmPackage(key));

    if (!res.ok || !data || data.success !== true) {
      const msg =
        typeof (data as any)?.error === 'string'
          ? (data as any).error
          : (data as any)?.message || `Failed to fetch metadata for ${key}`;
      throw new Error(msg);
    }
    // Unwrap unified format: metadata at data.data.metadata or data.metadata
    const metadata = (data as any).data?.metadata ?? (data as any).metadata;
    if (!metadata) throw new Error(`No metadata in response for ${key}`);
    setCached(key, metadata);
    return metadata;
  })();

  inFlight.set(key, p);
  try {
    return await p;
  } catch (e) {
    inFlight.delete(key);
    throw e;
  } finally {
    inFlight.delete(key);
  }
}

export function clearNpmPackageMetadataCache() {
  inFlight.clear();
  memory.clear();
  try {
    sessionStorage.removeItem(SESSION_KEY);
  } catch {
    // ignore
  }
}
