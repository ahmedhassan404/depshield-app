import { ACCEPTED_FILE_NAMES } from '@/constants/fileTypes';
import { useAuthStore } from '@/store/auth.store';
import type { Dependency, DependencyGraph } from '@/types';
import { withAuthHeaders } from './http';
import type { BackendGraphEdge, BackendGraphNode } from '@/utils/backendGraph';
import { adaptBackendGraph } from '@/utils/backendGraph';
import { buildDependenciesFromGraph } from './dependency.service';

export function validateFiles(files: File[]): { valid: File[]; invalid: string[] } {
  const valid: File[] = [];
  const invalid: string[] = [];
  for (const f of files) {
    if (ACCEPTED_FILE_NAMES.includes(f.name)) valid.push(f);
    else invalid.push(f.name);
  }
  return { valid, invalid };
}

/** Response from POST /api/scans/upload (unified format) */
type BackendUploadResponse =
  | {
      success: true;
      message?: string;
      data: {
        /** Graph document id (UUID) — use for /dashboard/:projectId and GET /api/graphs/:id */
        projectId: string;
        /** MongoDB Scan._id */
        scanId?: string;
        /** MongoDB Project._id */
        mongoProjectId?: string;
        projectName?: string;
        graph: { nodes: BackendGraphNode[]; edges: BackendGraphEdge[] };
        persisted?: boolean;
        persistenceWarning?: string;
      };
    }
  | {
      success: true;
      /** Legacy flat shape fallback */
      projectId: string;
      scanId?: string;
      mongoProjectId?: string;
      projectName?: string;
      graph: { nodes: BackendGraphNode[]; edges: BackendGraphEdge[] };
      persisted?: boolean;
      persistenceWarning?: string;
    }
  | { success: false; error?: { code: string; details?: unknown } | string; message?: string };

function xhrUpload(url: string, formData: FormData, onProgress: (pct: number) => void): Promise<BackendUploadResponse> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', url);
    xhr.responseType = 'json';
    const token = useAuthStore.getState().token;
    if (token) {
      xhr.setRequestHeader('Authorization', `Bearer ${token}`);
    }

    xhr.upload.onprogress = (evt) => {
      if (!evt.lengthComputable) return;
      const pct = Math.max(0, Math.min(100, Math.round((evt.loaded / evt.total) * 100)));
      onProgress(pct);
    };

    xhr.onerror = () => reject(new Error('Network error while uploading'));
    xhr.onload = () => resolve(xhr.response as BackendUploadResponse);

    xhr.send(formData);
  });
}

export type UploadResult = {
  /** MongoDB Scan._id when the server ran the full pipeline */
  mongoScanId: string | null;
  /** MongoDB Project._id */
  mongoProjectId: string | null;
  /** Graph UUID for routes and GET /api/graphs/:id */
  graphProjectId: string;
  /** Same as graphProjectId; kept for callers that still use `projectId` */
  projectId: string;
  /** Legacy alias: graph id used as analysis key in dashboard derivations */
  analysisId: string;
  /** Store-friendly scan id: prefer Mongo scan id when present */
  scanId: string;
  graph: DependencyGraph;
  dependencies: Dependency[];
  persisted: boolean;
  persistenceWarning?: string;
};

export async function uploadFiles(
  files: File[],
  socketScanId: string,
  onProgress: (pct: number) => void,
  options?: { mongoProjectId?: string }
): Promise<UploadResult> {
  const file = files[0];
  if (!file) throw new Error('No file to upload');

  const form = new FormData();
  form.append('packageJson', file, file.name);
  if (socketScanId) form.append('scanId', socketScanId);
  if (options?.mongoProjectId) form.append('projectId', options.mongoProjectId);

  onProgress(1);
  const res = await xhrUpload('/api/scans/upload', form, onProgress);
  if (!res.success) {
    const msg = typeof (res as any).error === 'string' ? (res as any).error : (res as any).message || 'Upload failed';
    throw new Error(msg);
  }

  // Unwrap unified format: data at res.data.* or res.* (legacy fallback)
  const payload = 'data' in res && res.data && typeof res.data === 'object' && 'projectId' in res.data
    ? res.data
    : res as any;

  const graph = adaptBackendGraph(payload.projectName, payload.graph);
  const graphProjectId = payload.projectId;
  const mongoScanId = typeof payload.scanId === 'string' && payload.scanId ? payload.scanId : null;
  const mongoProjectId = typeof payload.mongoProjectId === 'string' && payload.mongoProjectId ? payload.mongoProjectId : null;
  // B9 fix: Use shared buildDependenciesFromGraph instead of duplicate deriveDependencies
  const dependencies = buildDependenciesFromGraph(graphProjectId, graph);

  onProgress(100);
  return {
    mongoScanId,
    mongoProjectId,
    graphProjectId,
    projectId: graphProjectId,
    analysisId: graphProjectId,
    scanId: mongoScanId ?? graphProjectId,
    graph,
    dependencies,
    persisted: payload.persisted !== false,
    persistenceWarning: payload.persistenceWarning,
  };
}

/** Full tree from npm registry (no lockfile). POST /api/parse-package-json */
export async function parsePackageJsonFromRegistry(
  file: File,
  options?: { includeDevDependencies?: boolean; mongoProjectId?: string }
): Promise<{
  projectId: string;
  graph: DependencyGraph;
  dependencies: Dependency[];
  warnings: { code: string; message: string; depName?: string; range?: string }[];
}> {
  if (file.name !== 'package.json') {
    throw new Error('Only package.json is supported for registry resolution');
  }
  const includeDev = options?.includeDevDependencies !== false;
  const form = new FormData();
  form.append('packageJson', file, 'package.json');
  if (options?.mongoProjectId) form.append('projectId', options.mongoProjectId);
  const qs = includeDev ? '' : '?includeDevDependencies=false';
  const res = await fetch(
    `/api/parse-package-json${qs}`,
    withAuthHeaders({
      method: 'POST',
      body: form,
    })
  );
  const raw = (await res.json()) as any;
  if (!res.ok || !raw.success) {
    throw new Error(raw.message || raw.error || 'Registry resolution failed');
  }

  // Unwrap unified format
  const payload = raw.data ?? raw;

  const graph = adaptBackendGraph(payload.projectName, payload.graph);
  const projectId = payload.projectId;
  // B9 fix: Use shared buildDependenciesFromGraph
  const dependencies = buildDependenciesFromGraph(projectId, graph);
  return {
    projectId,
    graph,
    dependencies,
    warnings: payload.warnings ?? [],
  };
}
