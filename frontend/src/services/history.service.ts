import { API_ROUTES } from '@/constants/api';
import type { ProjectHistoryApiResponse, UserHistoryResponse } from '@/types/history.types';
import { fetchJson } from './http';

export async function fetchUserHistory(userId: string): Promise<UserHistoryResponse> {
  const { res, data } = await fetchJson<{
    success: boolean;
    data?: { projects?: unknown[] };
    projects?: unknown[];
    message?: string;
    error?: { code: string; details?: unknown } | string;
  }>(API_ROUTES.historyUser(userId));
  if (!res.ok) {
    const msg = typeof data?.error === 'string' ? data.error : data?.message || 'Failed to load history';
    throw new Error(msg);
  }
  // Unwrap from unified format: projects can be at data.data.projects or data.projects
  const projects = data.data?.projects ?? data.projects ?? [];
  return { success: true, projects } as UserHistoryResponse;
}

export async function fetchProjectHistory(projectId: string): Promise<ProjectHistoryApiResponse> {
  const { res, data } = await fetchJson<{
    success: boolean;
    data?: { project?: unknown; scans?: unknown[] };
    project?: unknown;
    scans?: unknown[];
    message?: string;
    error?: { code: string; details?: unknown } | string;
  }>(API_ROUTES.historyProject(projectId));
  if (!res.ok) {
    const msg = typeof data?.error === 'string' ? data.error : data?.message || 'Failed to load project history';
    throw new Error(msg);
  }
  const project = data.data?.project ?? data.project;
  const scans = data.data?.scans ?? data.scans ?? [];
  return { success: true, project, scans } as ProjectHistoryApiResponse;
}

export async function logHistoryAction(payload: {
  actionType: 'UPLOAD' | 'SCAN' | 'EXPORT' | 'VIEW';
  projectId?: string | null;
  scanId?: string | null;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  const { res } = await fetchJson(API_ROUTES.historyLog, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    /* best-effort */
  }
}
