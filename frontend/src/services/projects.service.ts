import { API_ROUTES } from '@/constants/api';
import { fetchJson } from './http';

export type ProjectDto = {
  id: string;
  name: string;
  description: string;
  lastScanId: string | null;
  createdAt: string;
  updatedAt?: string;
};

export async function listProjects(): Promise<ProjectDto[]> {
  const { res, data } = await fetchJson<{
    success: boolean;
    data?: { projects?: ProjectDto[] };
    projects?: ProjectDto[];
    message?: string;
    error?: { code: string; details?: unknown } | string;
  }>(API_ROUTES.projects, { method: 'GET' });
  if (!res.ok || !data?.success) {
    const msg = typeof data?.error === 'string' ? data.error : data?.message || 'Failed to load projects';
    throw new Error(msg);
  }
  return data.data?.projects ?? data.projects ?? [];
}

export async function createProject(name: string, description = ''): Promise<ProjectDto> {
  const { res, data } = await fetchJson<{
    success: boolean;
    data?: { project?: ProjectDto };
    project?: ProjectDto;
    message?: string;
    error?: { code: string; details?: unknown } | string;
  }>(API_ROUTES.projects, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, description }),
  });
  if (!res.ok || !data?.success) {
    const msg = typeof data?.error === 'string' ? data.error : data?.message || 'Failed to create project';
    throw new Error(msg);
  }
  const project = data.data?.project ?? data.project;
  if (!project) throw new Error('No project data in response');
  return project;
}
