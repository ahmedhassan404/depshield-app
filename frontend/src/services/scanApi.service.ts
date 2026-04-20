import { API_ROUTES } from '@/constants/api';
import { fetchJson } from './http';

type UnifiedResponse<T = Record<string, unknown>> = {
  success: boolean;
  message?: string;
  data?: T;
  error?: { code: string; details?: unknown } | string;
};

/** GET /api/scans/:scanId — Mongo scan document */
export async function fetchScanByMongoId(mongoScanId: string) {
  const { res, data } = await fetchJson<UnifiedResponse<{
    scan?: Record<string, unknown>;
  }>>(API_ROUTES.scanById(mongoScanId), { method: 'GET' });
  if (!res.ok || !data?.success) {
    const msg = typeof data?.error === 'string' ? data.error : data?.message || 'Scan not found';
    throw new Error(msg);
  }
  return data.data?.scan;
}

/** GET /api/dependencies/:scanId */
export async function fetchDependenciesByMongoScanId(mongoScanId: string) {
  const { res, data } = await fetchJson<UnifiedResponse<{
    dependencies?: unknown[];
  }>>(API_ROUTES.dependenciesByScan(mongoScanId), { method: 'GET' });
  if (!res.ok || !data?.success) {
    const msg = typeof data?.error === 'string' ? data.error : data?.message || 'Failed to load dependencies';
    throw new Error(msg);
  }
  return data.data?.dependencies ?? [];
}

/** GET /api/vulnerabilities/:scanId (Mongo id) */
export async function fetchVulnerabilitiesByMongoScanId(mongoScanId: string) {
  const { res, data } = await fetchJson<UnifiedResponse<{
    vulnerabilities?: unknown[];
  }>>(API_ROUTES.vulnerabilitiesByScan(mongoScanId), { method: 'GET' });
  if (!res.ok || !data?.success) {
    const msg = typeof data?.error === 'string' ? data.error : data?.message || 'Failed to load vulnerabilities';
    throw new Error(msg);
  }
  return data.data?.vulnerabilities ?? [];
}

/** GET /api/analysis/:scanId */
export async function fetchAnalysisByMongoScanId(mongoScanId: string) {
  const { res, data } = await fetchJson<UnifiedResponse<{
    analysis?: unknown[];
  }>>(API_ROUTES.analysisByScan(mongoScanId), { method: 'GET' });
  if (!res.ok || !data?.success) {
    const msg = typeof data?.error === 'string' ? data.error : data?.message || 'Failed to load analysis';
    throw new Error(msg);
  }
  return data.data?.analysis ?? [];
}
