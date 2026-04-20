import type { DependencyGraph, Dependency } from '@/types';
import { API_ROUTES } from '@/constants/api';
import { fetchJson, withAuthHeaders } from './http';
import type { BackendGraphEdge, BackendGraphNode } from '@/utils/backendGraph';
import { adaptBackendGraph } from '@/utils/backendGraph';

export async function getDependencyGraph(scanId: string): Promise<DependencyGraph> {
  const { res, data } = await fetchJson<{
    success: boolean;
    data?: { graph?: { nodes: BackendGraphNode[]; edges: BackendGraphEdge[] }; projectName?: string };
    // Legacy flat shape fallback
    graph?: { nodes: BackendGraphNode[]; edges: BackendGraphEdge[] };
    projectName?: string;
    error?: { code: string; details?: unknown } | string;
    message?: string;
  }>(API_ROUTES.graphs(scanId));

  if (!res.ok || !data || data.success !== true) {
    const msg = typeof data?.error === 'string' ? data.error : data?.message || 'Failed to fetch dependency graph';
    throw new Error(msg);
  }

  // Support both unified (data.data.graph) and legacy (data.graph) shapes
  const graph = data.data?.graph ?? data.graph;
  const projectName = data.data?.projectName ?? data.projectName;
  if (!graph) throw new Error('No graph data in response');

  return adaptBackendGraph(projectName, graph);
}

export function buildDependenciesFromGraph(projectId: string, g: DependencyGraph): Dependency[] {
  const dependentsByTarget = new Map<string, string[]>();
  for (const e of g.edges) {
    if (e.source === 'root') continue;
    if (!dependentsByTarget.has(e.target)) dependentsByTarget.set(e.target, []);
    dependentsByTarget.get(e.target)!.push(e.source);
  }

  return g.nodes
    .filter((n) => n.id !== 'root')
    .map((n) => ({
      dependencyId: `${projectId}:${n.name}`,
      projectId: projectId,
      packageName: n.name,
      version: n.version,
      isDevDependency: n.isDev,
      depth: n.depth,
      dependents: dependentsByTarget.get(n.id) || [],
    }));
}

export async function getDependencyList(scanId: string): Promise<Dependency[]> {
  const g = await getDependencyGraph(scanId);
  return buildDependenciesFromGraph(scanId, g);
}

export async function listSavedGraphs(): Promise<any[]> {
  const { res, data } = await fetchJson<{
    success: boolean;
    data?: { graphs: any[] };
    graphs?: any[];
    error?: { code: string; details?: unknown } | string;
    message?: string;
  }>(API_ROUTES.allGraphs);
  if (!res.ok || !data.success) {
    const msg = typeof data?.error === 'string' ? data.error : data?.message || 'Failed to list saved graphs';
    throw new Error(msg);
  }
  return data.data?.graphs ?? data.graphs ?? [];
}

export async function deleteSavedGraph(projectId: string): Promise<void> {
  const { res, data } = await fetchJson<{
    success: boolean;
    error?: { code: string; details?: unknown } | string;
    message?: string;
  }>(API_ROUTES.graphs(projectId), {
    method: 'DELETE',
  });
  if (!res.ok || !data.success) {
    const msg = typeof data?.error === 'string' ? data.error : data?.message || 'Failed to delete graph';
    throw new Error(msg);
  }
}

/** Download CSV export (requires auth). */
export async function downloadGraphCsv(projectId: string, filename = 'dependencies.csv'): Promise<void> {
  const res = await fetch(API_ROUTES.graphExportCsv(projectId), withAuthHeaders({ method: 'GET' }));
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error((err as { error?: string }).error || `Export failed (${res.status})`);
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export { adaptBackendGraph } from '@/utils/backendGraph';
