import type {
  DependencyGraph,
  DependencyGraphEdge,
  DependencyGraphNode,
  VulnerabilityAnalysisMeta,
} from '@/types';
import { normalizeSeverityLevel, normalizeVulnerability } from '@/utils/normalizeVulnerability';

/** Graph node shape returned by GET /api/graphs/:id and upload (matches backend Graph model). */
export type BackendGraphNode = {
  id: string;
  name?: string;
  type?: string;
  label?: string;
  status?: 'vulnerable' | 'safe' | 'unknown' | string;
  version?: string;
  isDevDependency?: boolean;
  metadata?: { latestVersion?: string };
  vulns?: unknown[];
  analysis_meta?: VulnerabilityAnalysisMeta;
  anomalyScore?: number;
  riskScore?: number;
  riskLevel?: string;
  explanation?: Record<string, unknown>;
};

export type BackendGraphEdge = {
  from: string;
  to: string;
  type?: 'direct' | 'direct-root' | 'transitive';
  isDevDependency?: boolean;
};

/**
 * Parse `package@version` node ids (scoped: `@scope/pkg@1.0.0`).
 */
export function parsePackageNodeId(nodeId: string): { name: string; version: string } | null {
  if (!nodeId || typeof nodeId !== 'string') return null;
  const last = nodeId.lastIndexOf('@');
  if (last <= 0) return null;
  const name = nodeId.slice(0, last);
  const version = nodeId.slice(last + 1);
  if (!name || !version) return null;
  return { name, version };
}

export function logicalPackageName(node: BackendGraphNode): string {
  const explicit = typeof node.name === 'string' ? node.name.trim() : '';
  if (explicit) return explicit;
  const parsed = parsePackageNodeId(node.id);
  if (parsed) return parsed.name;
  const label = typeof node.label === 'string' ? node.label.trim() : '';
  if (label) return label;
  return node.id;
}

export function logicalVersion(node: BackendGraphNode): string {
  const v = typeof node.version === 'string' ? node.version.trim() : '';
  if (v) return v;
  const parsed = parsePackageNodeId(node.id);
  if (parsed?.version) return parsed.version;
  return node.metadata?.latestVersion || 'unknown';
}

function riskLevelFromStatus(status: BackendGraphNode['status']): DependencyGraphNode['riskLevel'] {
  if (status === 'vulnerable') return 'high_risk';
  if (status === 'safe') return 'safe';
  return 'suspicious';
}

function riskScoreFromStatus(status: BackendGraphNode['status']): number {
  if (status === 'vulnerable') return 90;
  if (status === 'safe') return 10;
  return 50;
}

function riskFromBackendLevel(level: string | undefined): { riskLevel: DependencyGraphNode['riskLevel']; riskScore: number } | null {
  if (!level || typeof level !== 'string') return null;
  const l = level.toLowerCase();
  if (l === 'critical' || l === 'high') return { riskLevel: 'high_risk', riskScore: 90 };
  if (l === 'medium') return { riskLevel: 'suspicious', riskScore: 55 };
  if (l === 'low') return { riskLevel: 'safe', riskScore: 15 };
  return null;
}

function riskFromVulns(vulns: unknown[] | undefined): { riskLevel: DependencyGraphNode['riskLevel']; riskScore: number } {
  if (!vulns?.length) return { riskLevel: 'safe', riskScore: 10 };
  const levels = vulns.map((v) => {
    const o = v as { severity?: { level?: string } | string };
    const raw =
      typeof o?.severity === 'string'
        ? o.severity
        : String(o?.severity?.level || 'INFO');
    return normalizeSeverityLevel(raw);
  });
  const hasHigh = levels.some((x) => x === 'HIGH' || x === 'CRITICAL');
  const hasMed = levels.some((x) => x === 'MEDIUM');
  if (hasHigh) return { riskLevel: 'high_risk', riskScore: 90 };
  if (hasMed || levels.some((x) => x === 'LOW')) return { riskLevel: 'suspicious', riskScore: 55 };
  return { riskLevel: 'safe', riskScore: 10 };
}

function normalizeVulnsForNode(
  raw: unknown[] | undefined,
  pkgName: string,
  version: string
): ReturnType<typeof normalizeVulnerability>[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter(Boolean).map((v) => normalizeVulnerability(v, { name: pkgName, version }));
}

function buildDepthMap(rootId: string, edges: DependencyGraphEdge[]): Record<string, number> {
  const depth: Record<string, number> = { [rootId]: 0 };
  const bySource = new Map<string, string[]>();
  for (const e of edges) {
    if (!bySource.has(e.source)) bySource.set(e.source, []);
    bySource.get(e.source)!.push(e.target);
  }
  const q: string[] = [rootId];
  while (q.length) {
    const cur = q.shift()!;
    const next = bySource.get(cur) || [];
    for (const t of next) {
      if (depth[t] != null) continue;
      depth[t] = (depth[cur] ?? 0) + 1;
      q.push(t);
    }
  }
  return depth;
}

/**
 * Map backend graph (from API) to dashboard / store `DependencyGraph`.
 */
export function adaptBackendGraph(
  projectName: string | undefined,
  backend: { nodes: BackendGraphNode[]; edges: BackendGraphEdge[] }
): DependencyGraph {
  const backendRoot = backend.nodes.find((n) => n.type === 'root')?.id || projectName || 'project';
  const rootBackend = backend.nodes.find((n) => n.type === 'root');
  const rootVersion =
    rootBackend && typeof rootBackend.version === 'string' && rootBackend.version.trim()
      ? rootBackend.version.trim()
      : '—';

  const edges: DependencyGraphEdge[] = backend.edges
    .filter((e) => e.from && e.to)
    .map((e) => ({
      source: e.from === backendRoot ? 'root' : e.from,
      target: e.to === backendRoot ? 'root' : e.to,
      edgeType: e.type,
      isDev: Boolean(e.isDevDependency),
    }));

  const depthMap = buildDepthMap('root', edges);

  const nodes: DependencyGraphNode[] = [
    {
      id: 'root',
      name: projectName || backendRoot || 'root',
      version: rootVersion,
      riskLevel: 'safe',
      riskScore: 0,
      isDev: false,
      depth: 0,
    },
    ...backend.nodes
      .filter((n) => n.id && n.type !== 'root')
      .map((n) => {
        const pkgName = logicalPackageName(n);
        const version = logicalVersion(n);
        const vulns = normalizeVulnsForNode(n.vulns, pkgName, version);

        let riskLevel: DependencyGraphNode['riskLevel'];
        let riskScore: number;
        if (typeof n.riskScore === 'number' && Number.isFinite(n.riskScore)) {
          riskScore = Math.max(0, Math.min(100, Math.round(n.riskScore)));
          riskLevel =
            riskFromBackendLevel(n.riskLevel)?.riskLevel ?? riskLevelFromStatus(n.status);
        } else if (vulns.length) {
          const rv = riskFromVulns(n.vulns);
          riskLevel = rv.riskLevel;
          riskScore = rv.riskScore;
        } else {
          riskLevel = riskLevelFromStatus(n.status);
          riskScore = riskScoreFromStatus(n.status);
        }

        const out: DependencyGraphNode = {
          id: n.id,
          name: pkgName,
          version,
          riskLevel,
          riskScore,
          isDev: Boolean(n.isDevDependency),
          depth: depthMap[n.id] ?? 1,
        };
        if (vulns.length) out.vulnerabilities = vulns;
        if (n.analysis_meta && typeof n.analysis_meta === 'object') out.analysisMeta = n.analysis_meta;
        if (n.explanation && typeof n.explanation === 'object') out.explanation = n.explanation;
        if (typeof n.anomalyScore === 'number' && Number.isFinite(n.anomalyScore)) {
          out.anomalyScore = n.anomalyScore;
        }
        return out;
      }),
  ];

  return {
    nodes,
    edges,
    metadata: 'metadata' in backend ? backend.metadata as Record<string, unknown> : undefined,
  };
}
